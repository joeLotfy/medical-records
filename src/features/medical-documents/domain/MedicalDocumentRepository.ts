import { MedicalDocument } from "./MedicalDocument";

export interface MedicalDocumentRepository{

    getDocuments(): Promise<MedicalDocument[]>;

    getDocumentDetails(documentId:string): Promise<MedicalDocument>; //includes fullText

    uploadDocument(
        uri: string,
        name: string,
        mimeType: string,
    ): Promise<MedicalDocument>;

    retryExtraction(
        documentId:string, 
        destinationUri:string
    ): Promise<MedicalDocument>;

    deleteDocument(documentId: string): Promise<void>;

    downloadDocument(
        documentId:string,
        destinationUri: string,
    ): Promise<string>;

    downloadAndShareDocument(document:MedicalDocument): Promise<void>;
}