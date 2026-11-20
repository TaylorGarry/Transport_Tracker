
import mongoose, { Schema } from "mongoose";
import { getTaskManagerDB } from "../config/taskManagerDB";

const taskManagerUserSchema = new Schema(
  {},
  {
    strict: false,
    strictQuery: false,
    collection: "users",
  }
);

export const getTaskManagerUserModel = () => {
  const connection = getTaskManagerDB();

  return (
    connection.models.TaskManagerUser ||
    connection.model("TaskManagerUser", taskManagerUserSchema)
  );
};
