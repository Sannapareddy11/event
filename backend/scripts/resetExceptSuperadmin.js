require("dotenv").config();
const mongoose = require("mongoose");

async function run() {
  await mongoose.connect(process.env.MONGO_URI);
  const db = mongoose.connection.db;
  const collectionNames = (await db.listCollections().toArray()).map((c) => c.name);

  const deleted = {};
  for (const name of collectionNames) {
    if (name === "users") {
      const r = await db.collection(name).deleteMany({ role: { $ne: "superadmin" } });
      deleted[name] = r.deletedCount;
    } else {
      const r = await db.collection(name).deleteMany({});
      deleted[name] = r.deletedCount;
    }
  }

  const superadminsRemaining = await db.collection("users").countDocuments({ role: "superadmin" });
  console.log(JSON.stringify({ deleted, superadminsRemaining }, null, 2));
}

run()
  .then(async () => {
    await mongoose.disconnect();
  })
  .catch(async (err) => {
    console.error(err);
    try {
      await mongoose.disconnect();
    } catch (_) {}
    process.exit(1);
  });

