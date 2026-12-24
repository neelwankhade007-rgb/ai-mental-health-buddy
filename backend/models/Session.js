import mongoose from "mongoose";

const turnSchema = new mongoose.Schema(
  {
    role: {
      type: String,
      enum: ["user", "assistant"],
      required: true,
    },
    content: {
      type: String,
      required: true,
    },
  },
  { _id: false }
);

const flagsSchema = new mongoose.Schema(
  {
    noProfanity: { type: Boolean, default: false },
    language: { type: String, default: "English" },
    pendingLanguage: { type: String, default: "" },
    userName: { type: String, default: "" },
  },
  { _id: false }
);

const sessionSchema = new mongoose.Schema(
  {
    sessionId: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    recentTurns: {
      type: [turnSchema],
      default: [],
    },
    summary: {
      type: String,
      default: "",
    },
    flags: {
      type: flagsSchema,
      default: () => ({}),
    },
    moodTrail: {
      type: [mongoose.Schema.Types.Mixed],
      default: [],
    },
  },
  { timestamps: true }
);

sessionSchema.statics.findOrCreate = async function findOrCreate(sessionId) {
  let session = await this.findOne({ sessionId });
  if (!session) {
    session = await this.create({ sessionId });
  }
  return session;
};

export const Session = mongoose.model("Session", sessionSchema);
