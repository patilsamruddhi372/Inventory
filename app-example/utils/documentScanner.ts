import * as ImagePicker from "expo-image-picker";
import { Alert } from "react-native";

export class DocumentScanner {

  // Scan using camera
  static async scanFromCamera(): Promise<string | null> {

    const permission =
      await ImagePicker.requestCameraPermissionsAsync();

    if (!permission.granted) {

      Alert.alert(
        "Permission required",
        "Camera permission is required to scan document"
      );

      return null;
    }

    const result =
      await ImagePicker.launchCameraAsync({

        mediaTypes:
          ImagePicker.MediaTypeOptions.Images,

        allowsEditing: true,

        quality: 1,

        base64: false,
      });

    if (result.canceled) {

      return null;
    }

    return result.assets[0].uri;
  }

  // Scan from gallery
  static async scanFromGallery(): Promise<string | null> {

    const permission =
      await ImagePicker.requestMediaLibraryPermissionsAsync();

    if (!permission.granted) {

      Alert.alert(
        "Permission required",
        "Gallery permission required"
      );

      return null;
    }

    const result =
      await ImagePicker.launchImageLibraryAsync({

        mediaTypes:
          ImagePicker.MediaTypeOptions.Images,

        allowsEditing: true,

        quality: 1,

      });

    if (result.canceled) {

      return null;
    }

    return result.assets[0].uri;
  }

}
