import { 
    BackendExtractionRepository, 
    RealtimeDbDocumentRepository 
} from "../data/documentRepository";
import { ProcessUploadDocument } from "../domain/documentExtraction";

export const processUploadedDocument = new ProcessUploadDocument(
    new BackendExtractionRepository(
        process.env.EXPO_PUBLIC_BACKEND_URL!,
        process.env.EXPO_PUBLIC_API_KEY!
    ),
    new RealtimeDbDocumentRepository()
);