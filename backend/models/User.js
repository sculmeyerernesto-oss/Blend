import mongoose from "mongoose";

const userSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  password: { type: String, required: true },
  loyaltyStamps: { type: Number, default: 0 },
  freeCoffees: { type: Number, default: 0 }
}, {
  timestamps: true
});

// ESTA LÍNEA es la importante:
const User = mongoose.models.User || mongoose.model("User", userSchema);

export default User;
