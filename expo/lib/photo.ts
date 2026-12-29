// Choosing a profile photo: pick from the photo library, shrink it, and hand back what the upload needs.
import { requireOptionalNativeModule } from "expo";
import { Platform } from "react-native";

// Both parts live in the app's shell; a shell built before they were added has neither.
export const photoPickerAvailable =
  Platform.OS === "web" || (!!requireOptionalNativeModule("ExponentImagePicker") && !!requireOptionalNativeModule("ExpoImageManipulator"));

const picker = photoPickerAvailable ? (require("expo-image-picker") as typeof import("expo-image-picker")) : null;
const manipulator = photoPickerAvailable ? (require("expo-image-manipulator") as typeof import("expo-image-manipulator")) : null;

/** Returns a small square JPEG as base64, or null when the person cancels. */
export async function pickProfilePhoto(): Promise<{ base64: string; contentType: "image/jpeg" } | null> {
  if (!picker || !manipulator) throw new Error("Photo picker unavailable");
  const picked = await picker.launchImageLibraryAsync({ mediaTypes: ["images"], allowsEditing: true, aspect: [1, 1], quality: 1 });
  const asset = picked.canceled ? undefined : picked.assets[0];
  if (!asset) return null;
  const shrunk = await manipulator.manipulateAsync(asset.uri, [{ resize: { width: 512 } }], {
    compress: 0.7,
    format: manipulator.SaveFormat.JPEG,
    base64: true,
  });
  if (!shrunk.base64) throw new Error("Photo could not be prepared");
  return { base64: shrunk.base64, contentType: "image/jpeg" };
}
