
import React, { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  FlatList,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  Platform,
} from "react-native";
import * as DocumentPicker from "expo-document-picker";
import api from "../services/api";

const DOCUMENT_TYPES = [
  { label: "Driving Licence", value: 0 },
  { label: "Aadhaar", value: 1 },
  { label: "Photo", value: 2 },
  { label: "Police Verification", value: 3 },
];

type DriverDocument = {
  id: string;
  type: number | string;
  filePath: string;
  isVerified: boolean;
  remarks?: string | null;
  createdAt?: string;
};

type SelectedFile = {
  uri: string;
  name: string;
  mimeType?: string | null;
  file?: File;
};

function documentName(type: number | string) {
  if (typeof type === "number") {
    return DOCUMENT_TYPES.find((x) => x.value === type)?.label || "Document";
  }

  const found = DOCUMENT_TYPES.find(
    (x) => x.label.toLowerCase() === type.toLowerCase()
  );

  return found?.label || type;
}

function getDocuments(data: any): DriverDocument[] {
  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.items)) return data.items;
  if (Array.isArray(data?.data)) return data.data;
  if (Array.isArray(data?.documents)) return data.documents;
  return [];
}

function showMessage(title: string, message: string) {
  if (Platform.OS === "web") {
    window.alert(`${title}\n\n${message}`);
  } else {
    Alert.alert(title, message);
  }
}

export default function DocumentUploadScreen({
  onBack,
}: {
  onBack: () => void;
}) {
  const [selectedType, setSelectedType] = useState(0);
  const [selectedFile, setSelectedFile] = useState<SelectedFile | null>(null);
  const [documents, setDocuments] = useState<DriverDocument[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  const loadDocuments = useCallback(async () => {
    try {
      const response = await api.get("/driver/documents");
      setDocuments(getDocuments(response.data));
    } catch (error: any) {
      console.log("LOAD DOCUMENTS ERROR:", error?.response?.data || error);
      showMessage(
        "Could not load documents",
        error?.response?.data?.message ||
          error?.response?.data?.title ||
          error?.message ||
          "Please try again."
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadDocuments();
  }, [loadDocuments]);

  const chooseFile = async () => {
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: ["image/*", "application/pdf"],
        copyToCacheDirectory: true,
        multiple: false,
      });

      if (result.canceled || !result.assets?.length) return;

      const asset = result.assets[0];

      setSelectedFile({
        uri: asset.uri,
        name: asset.name || "driver-document",
        mimeType: asset.mimeType,
        file: (asset as any).file,
      });
    } catch (error: any) {
      showMessage(
        "File selection failed",
        error?.message || "Please try again."
      );
    }
  };

  const uploadDocument = async () => {
    if (!selectedFile) {
      showMessage("Select a file", "Please choose a document first.");
      return;
    }

    setUploading(true);

    try {
      const formData = new FormData();

      // Backend DocumentType enum:
      // 0 = DrivingLicense, 1 = Aadhaar, 2 = Photo, 3 = PoliceVerification
      formData.append("Type", String(selectedType));

      if (Platform.OS === "web") {
        let browserFile = selectedFile.file;

        // Fallback: retrieve the browser file from its URI if needed.
        if (!browserFile) {
          const response = await fetch(selectedFile.uri);
          browserFile = await response.blob().then(
            (blob) =>
              new File([blob], selectedFile.name, {
                type:
                  selectedFile.mimeType ||
                  blob.type ||
                  "application/octet-stream",
              })
          );
        }

        formData.append("File", browserFile, selectedFile.name);
      } else {
        formData.append(
          "File",
          {
            uri: selectedFile.uri,
            name: selectedFile.name,
            type: selectedFile.mimeType || "application/octet-stream",
          } as any
        );
      }

      await api.post("/driver/documents", formData);

      setSelectedFile(null);

      showMessage(
        "Upload successful",
        "Your document has been uploaded. It will be reviewed by the admin."
      );

      await loadDocuments();
    } catch (error: any) {
      const data = error?.response?.data;

      console.log("DOCUMENT UPLOAD ERROR:", data || error);
      console.log("DOCUMENT UPLOAD STATUS:", error?.response?.status);

      let message = "Please try again.";

      if (typeof data === "string") {
        message = data;
      } else if (data?.errors) {
        message = JSON.stringify(data.errors, null, 2);
      } else if (data?.message || data?.title) {
        message = data.message || data.title;
      } else if (error?.message) {
        message = error.message;
      }

      showMessage("Upload failed", message);
    } finally {
      setUploading(false);
    }
  };

  const renderDocument = ({ item }: { item: DriverDocument }) => (
    <View style={styles.documentCard}>
      <View style={styles.documentTop}>
        <View style={{ flex: 1 }}>
          <Text style={styles.documentName}>{documentName(item.type)}</Text>
          <Text style={styles.documentDate}>
            {item.createdAt
              ? new Date(item.createdAt).toLocaleDateString()
              : "Upload date unavailable"}
          </Text>
        </View>

        <View
          style={[
            styles.statusBadge,
            item.isVerified ? styles.approvedBadge : styles.pendingBadge,
          ]}
        >
          <Text
            style={[
              styles.statusText,
              item.isVerified ? styles.approvedText : styles.pendingText,
            ]}
          >
            {item.isVerified ? "Approved" : "Pending review"}
          </Text>
        </View>
      </View>

      {item.remarks ? (
        <Text style={styles.remarks}>Admin remarks: {item.remarks}</Text>
      ) : null}
    </View>
  );

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={onBack}>
          <Text style={styles.backText}>‹ Back</Text>
        </TouchableOpacity>

        <Text style={styles.headerTitle}>My Documents</Text>

        <TouchableOpacity
          onPress={() => {
            setRefreshing(true);
            loadDocuments();
          }}
        >
          <Text style={styles.refreshText}>
            {refreshing ? "Loading..." : "Refresh"}
          </Text>
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.infoCard}>
          <Text style={styles.infoTitle}>Driver verification</Text>
          <Text style={styles.infoText}>
            Upload clear copies of your required documents. The admin team
            will review them before approving your driver account.
          </Text>
        </View>

        <Text style={styles.sectionTitle}>Choose document type</Text>

        {DOCUMENT_TYPES.map((item) => (
          <TouchableOpacity
            key={item.value}
            style={[
              styles.typeOption,
              selectedType === item.value && styles.typeOptionSelected,
            ]}
            onPress={() => setSelectedType(item.value)}
          >
            <View style={styles.radioOuter}>
              {selectedType === item.value ? (
                <View style={styles.radioInner} />
              ) : null}
            </View>

            <Text
              style={[
                styles.typeText,
                selectedType === item.value && styles.typeTextSelected,
              ]}
            >
              {item.label}
            </Text>
          </TouchableOpacity>
        ))}

        <Text style={styles.sectionTitle}>Select your proof</Text>

        <TouchableOpacity style={styles.filePicker} onPress={chooseFile}>
          <Text style={styles.fileIcon}>＋</Text>

          <Text style={styles.filePickerTitle}>
            {selectedFile ? "Change selected file" : "Choose file"}
          </Text>

          <Text style={styles.filePickerHint}>
            Select an image or PDF from your phone
          </Text>

          {selectedFile ? (
            <Text style={styles.selectedFile} numberOfLines={2}>
              {selectedFile.name}
            </Text>
          ) : null}
        </TouchableOpacity>

        <TouchableOpacity
          style={[
            styles.uploadButton,
            (!selectedFile || uploading) && styles.disabledButton,
          ]}
          disabled={!selectedFile || uploading}
          onPress={uploadDocument}
        >
          {uploading ? (
            <ActivityIndicator color="#ffffff" />
          ) : (
            <Text style={styles.uploadButtonText}>Upload Document</Text>
          )}
        </TouchableOpacity>

        <View style={styles.documentsHeader}>
          <Text style={styles.sectionTitle}>Uploaded documents</Text>
          <Text style={styles.countText}>{documents.length} uploaded</Text>
        </View>

        {loading ? (
          <ActivityIndicator
            size="large"
            color="#0b9b70"
            style={{ marginTop: 20 }}
          />
        ) : documents.length === 0 ? (
          <Text style={styles.emptyText}>
            No documents uploaded yet. Select a document above to get started.
          </Text>
        ) : (
          <FlatList
            data={documents}
            renderItem={renderDocument}
            keyExtractor={(item, index) => item.id || String(index)}
            scrollEnabled={false}
          />
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#f4f7f6" },
  header: {
    minHeight: 58,
    paddingHorizontal: 15,
    backgroundColor: "#ffffff",
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    borderBottomWidth: 1,
    borderBottomColor: "#e5eae8",
  },
  backText: { color: "#0b9b70", fontSize: 16, fontWeight: "700" },
  headerTitle: { color: "#17231f", fontSize: 18, fontWeight: "800" },
  refreshText: { color: "#0b9b70", fontWeight: "700" },
  content: { padding: 16, paddingBottom: 40 },
  infoCard: {
    backgroundColor: "#e8f7f1",
    padding: 16,
    borderRadius: 12,
    marginBottom: 22,
  },
  infoTitle: { color: "#087b57", fontSize: 17, fontWeight: "800" },
  infoText: { color: "#526b5e", fontSize: 13, lineHeight: 20, marginTop: 6 },
  sectionTitle: {
    color: "#26352e",
    fontSize: 16,
    fontWeight: "800",
    marginBottom: 12,
    marginTop: 8,
  },
  typeOption: {
    flexDirection: "row",
    alignItems: "center",
    padding: 14,
    borderWidth: 1,
    borderColor: "#e0e8e3",
    backgroundColor: "#ffffff",
    borderRadius: 10,
    marginBottom: 9,
  },
  typeOptionSelected: {
    borderColor: "#0b9b70",
    backgroundColor: "#effaf5",
  },
  radioOuter: {
    width: 19,
    height: 19,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: "#0b9b70",
    alignItems: "center",
    justifyContent: "center",
    marginRight: 12,
  },
  radioInner: {
    width: 9,
    height: 9,
    borderRadius: 5,
    backgroundColor: "#0b9b70",
  },
  typeText: { color: "#52645a", fontSize: 14, fontWeight: "600" },
  typeTextSelected: { color: "#087b57", fontWeight: "800" },
  filePicker: {
    backgroundColor: "#ffffff",
    borderWidth: 1,
    borderStyle: "dashed",
    borderColor: "#0b9b70",
    borderRadius: 12,
    padding: 22,
    alignItems: "center",
  },
  fileIcon: { color: "#0b9b70", fontSize: 30, fontWeight: "500" },
  filePickerTitle: {
    color: "#087b57",
    fontSize: 16,
    fontWeight: "800",
    marginTop: 7,
  },
  filePickerHint: {
    color: "#829088",
    fontSize: 12,
    marginTop: 5,
    textAlign: "center",
  },
  selectedFile: {
    color: "#26352e",
    fontSize: 13,
    fontWeight: "700",
    marginTop: 12,
    textAlign: "center",
  },
  uploadButton: {
    backgroundColor: "#0b9b70",
    borderRadius: 10,
    padding: 15,
    alignItems: "center",
    marginTop: 14,
    marginBottom: 22,
  },
  disabledButton: { opacity: 0.5 },
  uploadButtonText: { color: "#ffffff", fontWeight: "800", fontSize: 15 },
  documentsHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: 8,
  },
  countText: { color: "#829088", fontSize: 12 },
  documentCard: {
    backgroundColor: "#ffffff",
    borderRadius: 11,
    padding: 14,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: "#e8eeeb",
  },
  documentTop: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  documentName: { color: "#26352e", fontSize: 14, fontWeight: "800" },
  documentDate: { color: "#829088", fontSize: 11, marginTop: 5 },
  statusBadge: { borderRadius: 20, paddingHorizontal: 9, paddingVertical: 6 },
  approvedBadge: { backgroundColor: "#e5f7ec" },
  pendingBadge: { backgroundColor: "#fff4dc" },
  statusText: { fontSize: 11, fontWeight: "800" },
  approvedText: { color: "#16834b" },
  pendingText: { color: "#a36a0b" },
  remarks: { color: "#b45309", fontSize: 12, marginTop: 10 },
  emptyText: {
    color: "#829088",
    fontSize: 13,
    textAlign: "center",
    padding: 20,
  },
});
