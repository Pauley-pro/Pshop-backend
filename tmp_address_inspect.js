require("dotenv").config();
const mongoose = require("mongoose");

(async () => {
  await mongoose.connect(process.env.DB_URL);
  const users = await mongoose.connection.db
    .collection("users")
    .find({}, { projection: { name: 1, email: 1, role: 1, addresses: 1 } })
    .toArray();
  console.log(JSON.stringify(users, null, 2));
  await mongoose.disconnect();
})().catch((error) => {
  console.error(error);
  process.exit(1);
});
