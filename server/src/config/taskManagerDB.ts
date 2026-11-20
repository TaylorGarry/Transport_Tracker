
import mongoose, { type Connection } from "mongoose";
import { env } from "./env";

let taskManagerConnection: Connection | null = null;
let connectionPromise: Promise<Connection> | null = null;

export const connectTaskManagerDB = async (): Promise<Connection> => {
  if (taskManagerConnection?.readyState === 1) {
    return taskManagerConnection;
  }

  if (connectionPromise) {
    return connectionPromise;
  }

  connectionPromise = (async () => {
    if (taskManagerConnection) {
      await taskManagerConnection.close().catch(() => {});
      taskManagerConnection = null;
    }

    const connection = mongoose.createConnection(
      env.taskManagerMongoUri,
      {
        serverSelectionTimeoutMS: 10000,
        maxPoolSize: 10,
        minPoolSize: 0,
      }
    );

    connection.on("error", (error) => {
      console.error(
        "[TaskManager DB] Connection error:",
        error.message
      );
    });

    connection.on("disconnected", () => {
      console.warn("[TaskManager DB] Disconnected");
    });

    await connection.asPromise();

    taskManagerConnection = connection;

    console.log("[TaskManager DB] Connected successfully");

    return connection;
  })();

  try {
    return await connectionPromise;
  } catch (error) {
    connectionPromise = null;
    taskManagerConnection = null;
    throw error;
  }
};

export const getTaskManagerDB = (): Connection => {
  if (
    !taskManagerConnection ||
    taskManagerConnection.readyState !== 1
  ) {
    throw new Error("TaskManager DB is not connected");
  }

  return taskManagerConnection;
};

export const disconnectTaskManagerDB = async (): Promise<void> => {
  if (taskManagerConnection) {
    await taskManagerConnection.close();
    taskManagerConnection = null;
  }

  connectionPromise = null;
};
