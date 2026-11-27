import mongoose from "mongoose";

const connectDatabase = (): void => {
  const dbUrl = process.env.DB_URL as string;
  mongoose
    .connect(dbUrl)
    .then((data) => {
      console.log(`mongodb connected with server: ${data.connection.host}`);
    })
    .catch((err) => {
      console.error(`mongodb connection error: ${(err as Error).message}`);
    });
};

export default connectDatabase;
