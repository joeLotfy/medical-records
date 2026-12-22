import * as FileSystem from "expo-file-system/legacy";
import { MedicalDocument } from "../domain/MedicalDocument";
import { MedicalDocumentRepository } from "../domain/MedicalDocumentRepository";
import { backendClient } from "../../../infrastructure/backend/backendClient";

// What the backend sends us (same shape as the backend's DocumentRecord).
interface DocumentDto {
  id: string;
  name: string;
  mimeType: string;
  sizeBytes: number;
  status: "processing" | "done" | "failed";
  content: {
    documentType: string;
    date: string;
    provider: string;
    language: string;
    fullText?: string;
  } | null;
  createdAt: string;
  updatedAt: string;
}

// Translates the backend's response into the app's own document model.
// If the backend ever changes shape, this is the only place to fix.
function mapDocument(dto: DocumentDto): MedicalDocument {
  return {
    id: dto.id,
    name: dto.name,
    mimeType: dto.mimeType,
    size: dto.sizeBytes,
    createdTime: dto.createdAt,
    modifiedTime: dto.updatedAt,
    status: dto.status,
    content: dto.content ?? null,
  };
}

class BackendMedicalDocumentRepository implements MedicalDocumentRepository {
  async getDocuments(): Promise<MedicalDocument[]> {
    const res = await backendClient.request("/documents");
    const list: DocumentDto[] = await res.json();
    return list.map(mapDocument);
  }

  async getDocumentDetails(documentId: string): Promise<MedicalDocument> {
    const res = await backendClient.request(`/documents/${documentId}`);
    return mapDocument(await res.json());
  }

  async uploadDocument(uri: string, name: string, mimeType: string): Promise<MedicalDocument> {
    // Gives us the full URL plus the Authorization header. (Despite its name,
    // fileSource just returns "url + auth header" for any backend path.)
    const { uri: url, headers } = await backendClient.fileSource("/documents");

    const result = await FileSystem.uploadAsync(url, uri, {
      httpMethod: "POST",
      uploadType: FileSystem.FileSystemUploadType.MULTIPART,
      fieldName: "file",        // must match the backend's `file` parameter
      mimeType,                 // sent as the file part's Content-Type
      parameters: { name },     // extra form field: the backend's `name` parameter
      headers,
    });

    // Like downloadAsync, uploadAsync does NOT throw on HTTP errors.
    // It reports them in `status`, so we have to check.
    if (result.status < 200 || result.status >= 300) {
      throw new Error(`Upload failed with status ${result.status}`);
    }

    // result.body is the raw response text, so we parse the JSON ourselves.
    const dto: DocumentDto = JSON.parse(result.body);

    // Same as before: extraction runs in the background, no await.
    this.retryExtraction(dto.id).catch((e) => console.log("Extraction request failed:", e));

    return mapDocument(dto); // status is "processing" at this point
  }

  // Runs extraction. Also serves as "retry" for documents that failed.
  async retryExtraction(documentId: string): Promise<MedicalDocument> {
    const res = await backendClient.request(`/documents/${documentId}/extract`, {
      method: "POST",
    });
    return mapDocument(await res.json());
  }

  async downloadDocument(documentId: string, destinationUri: string): Promise<string> {
    const { uri, headers } = await backendClient.fileSource(`/documents/${documentId}/file`);

    const result = await FileSystem.downloadAsync(uri, destinationUri, { headers });

    // downloadAsync does NOT throw on HTTP errors (like 401 or 404). It saves
    // the error text into the file and just reports the status, so we check it.
    if (result.status !== 200) {
      await FileSystem.deleteAsync(destinationUri, { idempotent: true });
      throw new Error(`Download failed with status ${result.status}`);
    }
    return result.uri;
  }

  async deleteDocument(documentId: string): Promise<void> {
    await backendClient.request(`/documents/${documentId}`, { method: "DELETE" });
  }

  // Unchanged from my drive version: it only uses downloadDocument above.
  async downloadAndShareDocument(document: MedicalDocument): Promise<void> {
    const cacheDirectory = FileSystem.cacheDirectory;
    if (!cacheDirectory) throw new Error("local cache directory is unavailable");

    const safeName = document.name.replace(/[\\/]/g, "_");
    const destinationUri = `${cacheDirectory}${document.id}_${safeName}`;

    const localUri = await this.downloadDocument(document.id, destinationUri);

    const Sharing = await import("expo-sharing");
    const isAvailable = await Sharing.isAvailableAsync();
    if (!isAvailable) throw new Error("document sharing is not available on this device!");

    await Sharing.shareAsync(localUri, {
      mimeType: document.mimeType,
      dialogTitle: `Open ${document.name}`,
    });
  }
}

//same export name as before, so screens importing it don't change.
export const medicalDocumentRepository = new BackendMedicalDocumentRepository();