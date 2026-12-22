export type DocumentStatus = "processing" | "done" | "failed";


const STUCK_AFTER_MS = 5*60*1000;

export interface ExtractedContent {
    documentType:string;
    date:string;
    provider:string;
    language:string;
    fullText?:string;
}

export interface MedicalDocument{
    id: string;
    name: string;
    mimeType: string;   //file type
    size: number | null;    //in bytes
    createdTime: string;
    modifiedTime: string;
    
    status: DocumentStatus;
    content: ExtractedContent | null;
    webViewLink?: string;
}


export function isExtractionStuck(document: MedicalDocument): boolean{
    return(
        document.status === "processing" &&
        Date.now() - new Date(document.modifiedTime).getTime() > STUCK_AFTER_MS
    );
}