import type { DocumentRepository, DocumnetRecord, ExtractedContent, ExtractionRepository } from "../domain/documentExtraction";
import { getDatabase, ref, set } from "firebase/database";

export class BackendExtractionRepository implements ExtractionRepository{

    constructor(
        private readonly baseUrl: string,
        private readonly getIdToken: () => Promise<string>,
        // private readonly apiKey: string
    ) {}

    async extract(file: {
        mimeType: string; 
        base64: string; 
    }): Promise<ExtractedContent> {
        const token = await this.getIdToken();
        
        const res = await fetch(`${this.baseUrl}/extract`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                // "x-api-key": this.apiKey,
                Authorization: `Bearer ${token}`,
            },
            body: JSON.stringify(file),
        });
        if(!res.ok)
            throw new Error(`Backend returned ${res.status}`)
        ;


        //translate backend json into my domain shape
        const data = await res.json();
        return {
            documentType: data.documentType ?? "",
            date: data.date ?? "",
            provider: data.provider ?? "",
            language: data.language ?? "",
            fullText: data.fullText ?? "",
        };
    }
}





//store docs in firebase realtime database
export class RealtimeDbDocumentRepository implements DocumentRepository {
    async save(userId: string, record: DocumnetRecord): Promise<void> {
        const docRef = ref(
            getDatabase(),
            `users/${userId}/documents/${record.driveFileId}`
        );

        //realtime database throw an error on `undefined` values
        await set(docRef, JSON.parse(JSON.stringify(record)));
    }
}