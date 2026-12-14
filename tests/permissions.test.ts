import { test } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { MongoMemoryReplSet } from "mongodb-memory-server";
import { classroom, AccessError } from "../lib/classroom";
import { actionSchema } from "../lib/validation";
test("valida fecha real, hora y asignaturas libres", () => {
  const e = {
    title: "Tema 1",
    subject: "Programación",
    type: "Examen",
    date: "2026-02-30",
    time: "09:00",
  };
  assert.equal(
    actionSchema.safeParse({ action: "save", classId: randomUUID(), event: e })
      .success,
    false,
  );
  assert.equal(
    actionSchema.safeParse({
      action: "save",
      classId: randomUUID(),
      event: { ...e, date: "2026-02-28" },
    }).success,
    true,
  );
});
test(
  "login real, sesiones y permisos con MongoDB",
  { timeout: 180000 },
  async () => {
    const replica = await MongoMemoryReplSet.create({ replSet: { count: 1 } });
    process.env.MONGODB_URI = replica.getUri();
    process.env.MONGODB_DB = "calendar_test";
    process.env.BETTER_AUTH_SECRET =
      "test-only-secret-32-characters-long-not-production";
    process.env.BETTER_AUTH_URL = "http://localhost:3000";
    const { createAuth } = await import("../lib/auth");
    const { database, mongoClient } = await import("../lib/mongodb");
    try {
      const provisioning = createAuth(),
        auth = createAuth(),
        db = database(),
        service = classroom(db);
      await service.indexes();
      const firstUser = (
        await provisioning.api.signUpEmail({
          body: {
            name: "Primera persona",
            email: "first@example.test",
            password: "first-password-user-123",
          },
        })
      ).user.id;
      const secondUser = (
        await provisioning.api.signUpEmail({
          body: {
            name: "Segundo usuario",
            email: "second@example.test",
            password: "second-password-user-123",
          },
        })
      ).user.id;
      const login = await auth.handler(
        new Request("http://localhost:3000/api/auth/sign-in/email", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Origin: "http://localhost:3000",
          },
          body: JSON.stringify({
            email: "first@example.test",
            password: "first-password-user-123",
          }),
        }),
      );
      assert.equal(login.status, 200);
      const cookies = login.headers
        .getSetCookie()
        .map((c) => c.split(";")[0])
        .join("; ");
      assert.ok(cookies);
      const session = await auth.api.getSession({
        headers: new Headers({ cookie: cookies }),
      });
      assert.equal(session?.user.id, firstUser);
      const bad = await auth.handler(
        new Request("http://localhost:3000/api/auth/sign-in/email", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Origin: "http://localhost:3000",
          },
          body: JSON.stringify({
            email: "first@example.test",
            password: "wrong-password-user-123",
          }),
        }),
      );
      assert.ok(bad.status >= 400);
      const signup = await auth.handler(
        new Request("http://localhost:3000/api/auth/sign-up/email", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Origin: "http://localhost:3000",
          },
          body: JSON.stringify({
            name: "Nueva cuenta",
            email: "new@example.test",
            password: "new-password-user-123",
          }),
        }),
      );
      assert.equal(signup.status, 200);
      const a = await service.create(firstUser, "DAW A"),
        b = await service.create(firstUser, "DAW B"),
        secondClass = await service.create(secondUser, "DAW C");
      const groups = (await service.list(firstUser)).classes;
      assert.equal(groups.length, 2);
      assert.notEqual(groups[0].code, groups[1].code);
      assert.equal((await service.list(secondUser)).classes[0].id, secondClass);
      await assert.rejects(() => service.events(secondUser, a), AccessError);
      await assert.rejects(
        () => service.join(secondUser, "000000000000"),
        AccessError,
      );
      await service.join(secondUser, groups.find((g) => g.id === a)!.code);
      await service.join(secondUser, groups.find((g) => g.id === a)!.code);
      assert.equal((await service.list(secondUser)).classes.length, 2);
      const exam = {
        title: "Tema 1",
        subject: "Programación",
        type: "Examen",
        date: "2026-11-26",
        time: "09:00",
      };
      const savedId = await service.save(firstUser, a, exam, "Primera persona");
      const e = (await service.events(secondUser, a))[0];
      assert.equal(e.title, "Tema 1");
      assert.equal(e.author, "Primera persona");
      assert.equal(savedId, e.id);
      const updatedId = await service.save(
        secondUser,
        a,
        {
          ...exam,
          id: e.id,
          title: "Tema actualizado",
        },
        "Segundo usuario",
      );
      assert.equal(updatedId, e.id);
      assert.equal(
        (await service.events(firstUser, a))[0].title,
        "Tema actualizado",
      );
      assert.equal(
        (await service.events(firstUser, a))[0].author,
        "Primera persona",
      );
      await assert.rejects(
        () => service.save(secondUser, b, exam, "Segundo usuario"),
        AccessError,
      );
      await service.remove(secondUser, a, e.id);
      assert.equal((await service.events(firstUser, a)).length, 0);
      const account = await db
        .collection("account")
        .findOne({ providerId: "credential" });
      assert.ok(account?.password);
      assert.notEqual(account.password, "first-password-user-123");
      await auth.api.signOut({ headers: new Headers({ cookie: cookies }) });
      assert.equal(
        await auth.api.getSession({
          headers: new Headers({ cookie: cookies }),
        }),
        null,
      );
    } finally {
      await mongoClient().close();
      await replica.stop();
    }
  },
);
