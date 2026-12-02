import mongoose, { Model, Schema } from "mongoose";

/*
 * Registers a model once per process.
 *
 * In development, editing a model file re-runs it while Mongoose still
 * holds the model built from the old schema. Reusing that one silently
 * drops any newly added fields on save, so it is replaced instead.
 */

export function registerModel<T>(name: string, schema: Schema<T>): Model<T> {
  if (process.env.NODE_ENV !== "production" && mongoose.models[name]) {
    mongoose.deleteModel(name);
  }

  return (
    (mongoose.models[name] as Model<T> | undefined) ||
    mongoose.model<T>(name, schema)
  );
}
