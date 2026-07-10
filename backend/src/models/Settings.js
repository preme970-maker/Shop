import mongoose from "mongoose";

const { Schema } = mongoose;

const SettingsSchema = new Schema(
  {
    businessName: { type: String, default: "Local Sell Shop" },
    marketTagline: { type: String, default: "Local Finds. Real People. Stronger Together." },
    marketLocation: { type: String, default: "Serving local communities near you" },
    marketRadiusMiles: { type: Number, default: 10, min: 1, max: 100 },
    phone: { type: String, default: "" },
    whatsapp: { type: String, default: "" },
    address: { type: String, default: "" },
    heroTitle: { type: String, default: "Your neighborhood. Your marketplace. Your people." },
    heroSubtitle: { type: String, default: "Local Sell Shop connects you with trusted sellers in your community. Great finds, affordable prices, and real impact right around the corner." },
    heroImage: { type: String, default: "" },
    communityTitle: { type: String, default: "Support Your Community" },
    communityText: { type: String, default: "When you shop local, you help neighbors grow, create jobs, and build a stronger community for everyone." },
    newsletterTitle: { type: String, default: "Stay in the loop" },
    newsletterSubtitle: { type: String, default: "Get local deals, seller spotlights, and community updates straight to your inbox." },
    deliveryAreas: { type: [String], default: [] },
    deliveryFee: { type: Number, default: 0, min: 0 },
    deliveryEnabled: { type: Boolean, default: true },
    pickupEnabled: { type: Boolean, default: true },
    deliveryNotice: { type: String, default: "La livraison est disponible dans les villes selectionnees par la boutique." },
    useDistanceCheck: { type: Boolean, default: false },
    storeLat: { type: Number, default: null },
    storeLng: { type: Number, default: null },
    deliveryRadiusKm: { type: Number, default: 20, min: 0 },
    lowStockThreshold: { type: Number, default: 3, min: 0 },
    primaryColor: { type: String, default: "#111111" },
    accentColor: { type: String, default: "#f59e0b" },
    logoUrl: { type: String, default: "" },
    socialFacebook: { type: String, default: "" },
    socialInstagram: { type: String, default: "" },
    socialTiktok: { type: String, default: "" },
    notifyEmail: { type: String, default: "" },
  },
  { timestamps: true },
);

SettingsSchema.statics.getSingleton = async function getSingleton() {
  let doc = await this.findOne();
  if (!doc) {
    doc = await this.create({});
  }
  return doc;
};

export const Settings = mongoose.model("Settings", SettingsSchema);
