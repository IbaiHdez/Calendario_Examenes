import { randomBytes, randomUUID } from "node:crypto";
import type { Db } from "mongodb";
import { examSchema } from "./validation";
type ClassRecord = {
  _id: string;
  name: string;
  code: string;
  createdBy?: string;
  teacherId?: string;
  createdAt: Date;
};
type Member = { _id: string; classId: string; studentId: string };
type ExamRecord = {
  _id: string;
  classId: string;
  title: string;
  subject: string;
  date: string;
  time: string;
  description: string;
  location: string;
  authorId?: string;
  authorName?: string;
};
export class AccessError extends Error {
  constructor(
    message: string,
    public status = 403,
  ) {
    super(message);
  }
}
export function classroom(db: Db) {
  const classes = db.collection<ClassRecord>("classes"),
    members = db.collection<Member>("class_members"),
    exams = db.collection<ExamRecord>("exams");
  async function canRead(userId: string, classId: string) {
    return (
      !!(await members.findOne({ classId, studentId: userId })) ||
      !!(await classes.findOne({
        _id: classId,
        $or: [{ createdBy: userId }, { teacherId: userId }],
      }))
    );
  }
  return {
    async indexes() {
      await Promise.all([
        classes.createIndex({ code: 1 }, { unique: true }),
        classes.createIndex({ createdBy: 1 }),
        members.createIndex({ classId: 1, studentId: 1 }, { unique: true }),
        members.createIndex({ studentId: 1 }),
        exams.createIndex({ classId: 1, date: 1 }),
        db
          .collection("join_limits")
          .createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 }),
      ]);
    },
    async list(userId: string) {
      const joined = await members.find({ studentId: userId }).toArray();
      const records = await classes
        .find({
          $or: [
            { _id: { $in: joined.map((m) => m.classId) } },
            { createdBy: userId },
            { teacherId: userId },
          ],
        })
        .sort({ createdAt: 1 })
        .toArray();
      return {
        classes: records.map((c) => ({
          id: c._id,
          name: c.name,
          code: c.code,
        })),
      };
    },
    async create(userId: string, name: string) {
      if (!name.trim() || name.length > 70)
        throw new AccessError("Nombre no válido.", 400);
      const id = randomUUID();
      await classes.insertOne({
        _id: id,
        name: name.trim(),
        code: randomBytes(6).toString("hex").toUpperCase(),
        createdBy: userId,
        createdAt: new Date(),
      });
      await members.insertOne({
        _id: randomUUID(),
        classId: id,
        studentId: userId,
      });
      return id;
    },
    async join(userId: string, code: string) {
      const window = Math.floor(Date.now() / 60000),
        limits = db.collection<{ _id: string; count: number; expiresAt: Date }>(
          "join_limits",
        );
      const limit = await limits.findOneAndUpdate(
        { _id: userId + ":" + window },
        {
          $inc: { count: 1 },
          $setOnInsert: { expiresAt: new Date(Date.now() + 120000) },
        },
        { upsert: true, returnDocument: "after" },
      );
      if ((limit?.count || 0) > 10)
        throw new AccessError("Demasiados intentos. Espera un minuto.", 429);
      const group = await classes.findOne({ code: code.trim().toUpperCase() });
      if (!group)
        throw new AccessError("No encontramos una clase con ese código.", 404);
      await members.updateOne(
        { classId: group._id, studentId: userId },
        {
          $setOnInsert: {
            _id: randomUUID(),
            classId: group._id,
            studentId: userId,
          },
        },
        { upsert: true },
      );
      return group._id;
    },
    async events(userId: string, classId: string) {
      if (!(await canRead(userId, classId)))
        throw new AccessError("No tienes acceso a esta clase.");
      return (
        await exams.find({ classId }).sort({ date: 1, time: 1 }).toArray()
      ).map(({ _id, ...e }) => ({
        ...e,
        id: _id,
        type: "Examen",
        author: e.authorName || "Usuario",
      }));
    },
    async save(
      userId: string,
      classId: string,
      input: unknown,
      authorName: string,
    ) {
      if (!(await canRead(userId, classId)))
        throw new AccessError("Únete a esta clase para publicar exámenes.");
      const { id, type, ...values } = examSchema.parse(input);
      if (id) {
        const r = await exams.updateOne({ _id: id, classId }, { $set: values });
        if (!r.matchedCount)
          throw new AccessError("El examen ya no existe.", 404);
        return id;
      } else {
        const createdId = randomUUID();
        await exams.insertOne({
          _id: createdId,
          classId,
          ...values,
          authorId: userId,
          authorName: authorName.trim() || "Usuario",
        });
        return createdId;
      }
    },
    async remove(userId: string, classId: string, id: string) {
      if (!(await canRead(userId, classId)))
        throw new AccessError("Únete a esta clase para gestionar exámenes.");
      const r = await exams.deleteOne({ _id: id, classId });
      if (!r.deletedCount)
        throw new AccessError("El examen ya no existe.", 404);
    },
  };
}
