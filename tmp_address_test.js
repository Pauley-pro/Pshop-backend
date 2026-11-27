require("dotenv").config();
const mongoose = require("mongoose");
const jwt = require("jsonwebtoken");
const axios = require("axios");

const BASE = "http://localhost:8000/api/v2/user";
const USER_ID = "6871232789522232de54e3d2";
const HOME_ID = "65e84aaa37460283e5fcdfed";
const HOME_ORIGINAL = {
  country: "NG",
  city: "OY",
  address1: "2, Bethel Street, Ibadan, Oyo State.",
  address2: "2, Bethel Street, Ibadan, Oyo State.",
  zipCode: "200101",
  addressType: "Home",
};

const api = (token) =>
  axios.create({
    baseURL: BASE,
    headers: { Cookie: `token=${token}` },
    validateStatus: () => true,
  });

(async () => {
  await mongoose.connect(process.env.DB_URL);

  const token = jwt.sign({ id: USER_ID }, process.env.JWT_SECRET_KEY, {
    expiresIn: process.env.JWT_EXPIRES,
  });
  const client = api(token);

  const show = async (label) => {
    const { data } = await client.get("/getuser");
    console.log(label, JSON.stringify(data.user?.addresses ?? data, null, 2));
    return data.user?.addresses ?? [];
  };

  console.log("--- initial ---");
  await show("addresses:");

  console.log("\n--- add Office ---");
  let res = await client.put("/update-user-addresses", {
    country: "NG",
    city: "OY",
    address1: "1 Test Office Road",
    address2: "",
    zipCode: "200102",
    addressType: "Office",
  });
  console.log("status", res.status, res.data.message ?? res.data.success);
  let addresses = await show("addresses:");
  const office = addresses.find((a) => a.addressType === "Office");
  if (!office) throw new Error("Office address was not created");
  console.log("created office id:", office._id);

  console.log("\n--- edit Office (same type, no duplicate error) ---");
  res = await client.put("/update-user-addresses", {
    addressId: office._id,
    country: "NG",
    city: "OY",
    address1: "99 Updated Office Road",
    address2: "Floor 3",
    zipCode: "200103",
    addressType: "Office",
  });
  console.log("status", res.status, res.data.message ?? res.data.success);
  addresses = await show("addresses:");
  const updatedOffice = addresses.find((a) => a.addressType === "Office");
  console.log("updated office:", JSON.stringify(updatedOffice));
  if (updatedOffice.address1 !== "99 Updated Office Road") {
    throw new Error("Office address was not updated");
  }

  console.log("\n--- edit existing Home (same type) ---");
  res = await client.put("/update-user-addresses", {
    addressId: HOME_ID,
    ...HOME_ORIGINAL,
    address2: "Edited apartment note",
  });
  console.log("status", res.status, res.data.message ?? res.data.success);
  addresses = await show("addresses:");
  const home = addresses.find((a) => String(a._id) === HOME_ID);
  console.log("home after edit:", JSON.stringify(home));
  if (home.address2 !== "Edited apartment note") {
    throw new Error("Home address was not updated");
  }

  console.log("\n--- revert Home ---");
  res = await client.put("/update-user-addresses", {
    addressId: HOME_ID,
    ...HOME_ORIGINAL,
  });
  console.log("status", res.status, res.data.message ?? res.data.success);

  console.log("\n--- delete test Office ---");
  res = await client.delete(`/delete-user-address/${office._id}`);
  console.log("status", res.status, res.data.message ?? res.data.success);
  addresses = await show("final addresses:");

  const ok =
    addresses.length === 1 &&
    String(addresses[0]._id) === HOME_ID &&
    addresses[0].address2 === HOME_ORIGINAL.address2;
  console.log("\nRESULT:", ok ? "PASS" : "FAIL");

  await mongoose.disconnect();
  process.exit(ok ? 0 : 1);
})().catch(async (error) => {
  console.error("TEST ERROR:", error.response?.data ?? error.message);
  await mongoose.disconnect().catch(() => {});
  process.exit(1);
});
