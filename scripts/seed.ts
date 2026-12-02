// import "../next-env";
// import dotenv from "dotenv";

// dotenv.config({
//   path: ".env.local",
// });

import mongoose from "mongoose";

import { connectDB } from "@/lib/mongodb/connection";

import Shop from "@/models/shop";
import Service from "@/models/service";
import ShopService from "@/models/shopservice";
import User from "@/models/user";

async function seed() {
  try {
    await connectDB();

    console.log("Connected to MongoDB");

    // Clear existing demo data
    await ShopService.deleteMany({});
    await Service.deleteMany({});
    await Shop.deleteMany({});
    await User.deleteMany({});

    console.log("Old demo data removed");


    const shopOwner = await User.create({
  firebaseUid: "demo-shop-owner-firebase-uid",
  phoneNumber: "+919999999999",
  name: "Demo Shop Owner",
  role: "shop_owner",
  isActive: true,
});
    // -------------------------
    // SERVICES
    // -------------------------

    const services = await Service.insertMany([
      {
        name: "Complete Blood Count",
        slug: "complete-blood-count",
        description:
          "Complete blood count test including major blood parameters.",
        category: "Blood Tests",
      },

      {
        name: "Blood Sugar Test",
        slug: "blood-sugar-test",
        description:
          "Blood glucose testing for monitoring blood sugar levels.",
        category: "Blood Tests",
      },

      {
        name: "Lipid Profile",
        slug: "lipid-profile",
        description:
          "Cholesterol and triglyceride testing.",
        category: "Health Packages",
      },

      {
        name: "Thyroid Profile",
        slug: "thyroid-profile",
        description:
          "Thyroid hormone testing.",
        category: "Health Packages",
      },

      {
        name: "Vitamin D Test",
        slug: "vitamin-d-test",
        description:
          "Vitamin D level testing.",
        category: "Blood Tests",
      },

      {
        name: "ECG",
        slug: "ecg",
        description:
          "Electrocardiogram test.",
        category: "Heart Health",
      },

      {
        name: "Health Checkup",
        slug: "health-checkup",
        description:
          "Basic preventive health checkup.",
        category: "Health Packages",
      },
    ]);

    console.log(`${services.length} services created`);

    // -------------------------
    // SHOPS
    // -------------------------

    // Demo shops skip onboarding: they start approved, so customers see them.
    const demoApplication = {
      status: "approved",
      businessType: "diagnostic_centre",
      ownerName: "Demo Shop Owner",
      registrationNumber: "DEMO-REG-0001",
      reviewedAt: new Date(),
    };

    const shops = await Shop.insertMany([
      {
        ...demoApplication,
        name: "HealthCare Diagnostics",
        slug: "healthcare-diagnostics",
        description:
          "Diagnostic center offering laboratory tests and health packages.",
        phoneNumber: "+919876543210",
        email: "demo@healthcare.com",

        ownerId: shopOwner._id,

        address: {
          addressLine: "Delhi Road",
          city: "Meerut",
          state: "Uttar Pradesh",
          pincode: "250001",
          // Approximate, for demo distances.
          latitude: 28.9706,
          longitude: 77.6869,
        },
      },

      {
        ...demoApplication,
        name: "MediCare Lab",
        slug: "medicare-lab",
        description:
          "Modern diagnostic laboratory providing blood tests and health packages.",
        phoneNumber: "+919876543211",
        
        email: "demo@medicare.com",
        ownerId: shopOwner._id,


        address: {
          addressLine: "Garh Road",
          city: "Meerut",
          state: "Uttar Pradesh",
          pincode: "250004",
          // Approximate, for demo distances.
          latitude: 28.9935,
          longitude: 77.7270,
        },
      },

      {
        ...demoApplication,
        name: "City Health Center",
        slug: "city-health-center",
        description:
          "Healthcare center offering diagnostics and preventive health services.",
        phoneNumber: "+919876543212",
        email: "demo@cityhealth.com",

        ownerId: shopOwner._id,

        address: {
          addressLine: "Shastri Nagar",
          city: "Meerut",
          state: "Uttar Pradesh",
          pincode: "250004",
          // Approximate, for demo distances.
          latitude: 28.9643,
          longitude: 77.7265,
        },
      },
    ]);

    console.log(`${shops.length} shops created`);

    // -------------------------
    // SHOP SERVICES
    // -------------------------

    const shopServices = [
      // HealthCare Diagnostics
      {
        shopId: shops[0]._id,
        serviceId: services[0]._id,
        price: 399,
        durationMinutes: 30,
        discountPercentage: 10,
      },

      {
        shopId: shops[0]._id,
        serviceId: services[1]._id,
        price: 199,
        durationMinutes: 15,
        discountPercentage: 5,
      },

      {
        shopId: shops[0]._id,
        serviceId: services[2]._id,
        price: 699,
        durationMinutes: 30,
        discountPercentage: 10,
      },

      {
        shopId: shops[0]._id,
        serviceId: services[3]._id,
        price: 599,
        durationMinutes: 30,
        discountPercentage: 5,
      },

      {
        shopId: shops[0]._id,
        serviceId: services[5]._id,
        price: 299,
        durationMinutes: 20,
        discountPercentage: 0,
      },

      // MediCare Lab
      {
        shopId: shops[1]._id,
        serviceId: services[0]._id,
        price: 349,
        durationMinutes: 25,
        discountPercentage: 5,
      },

      {
        shopId: shops[1]._id,
        serviceId: services[1]._id,
        price: 149,
        durationMinutes: 15,
        discountPercentage: 10,
      },

      {
        shopId: shops[1]._id,
        serviceId: services[3]._id,
        price: 549,
        durationMinutes: 30,
        discountPercentage: 10,
      },

      {
        shopId: shops[1]._id,
        serviceId: services[4]._id,
        price: 799,
        durationMinutes: 30,
        discountPercentage: 5,
      },

      {
        shopId: shops[1]._id,
        serviceId: services[6]._id,
        price: 999,
        durationMinutes: 45,
        discountPercentage: 15,
      },

      // City Health Center
      {
        shopId: shops[2]._id,
        serviceId: services[0]._id,
        price: 425,
        durationMinutes: 30,
        discountPercentage: 0,
      },

      {
        shopId: shops[2]._id,
        serviceId: services[2]._id,
        price: 749,
        durationMinutes: 35,
        discountPercentage: 5,
      },

      {
        shopId: shops[2]._id,
        serviceId: services[5]._id,
        price: 249,
        durationMinutes: 20,
        discountPercentage: 10,
      },

      {
        shopId: shops[2]._id,
        serviceId: services[6]._id,
        price: 899,
        durationMinutes: 45,
        discountPercentage: 10,
      },
    ];

    const insertedShopServices =
      await ShopService.insertMany(shopServices);

    console.log(
      `${insertedShopServices.length} shop services created`
    );

    console.log("Database seeding completed successfully");

    await mongoose.connection.close();

    process.exit(0);
  } catch (error) {
    console.error("Seed error:", error);

    await mongoose.connection.close();

    process.exit(1);
  }
}

seed();