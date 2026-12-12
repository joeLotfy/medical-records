import { getAuth } from "@firebase/auth";
import { 
    BackendExtractionRepository, 
    RealtimeDbDocumentRepository 
} from "../data/documentRepository";
import { ProcessUploadDocument } from "../domain/documentExtraction";

export const processUploadedDocument = new ProcessUploadDocument(
    new BackendExtractionRepository(
        process.env.EXPO_PUBLIC_BACKEND_URL!,
        // process.env.EXPO_PUBLIC_API_KEY!
        //this function runs each time the app needs a token
        async () => {
            const user = getAuth().currentUser;
            if (!user)
                throw new Error("Request from a not Signed In user!!!!!")
            ;
            return user.getIdToken();
        }
    ),
    new RealtimeDbDocumentRepository()
);