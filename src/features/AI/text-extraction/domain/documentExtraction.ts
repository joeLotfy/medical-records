export type DocumentStatus = "processing" | "done" | "failed";

//what AI extracts from the doc
export interface ExtractedContent {
    documentType: string;
    date: string;
    provider: string;
    language: string;
    fullText: string;
}

//what i store for each doc
export interface DocumnetRecord {
    universalId: string;
    driveFileId: string;
    status: DocumentStatus;
    content?: ExtractedContent;     //present when status is done
    createdAt?: number;
}

//repository interfaces: what the domain needs from outside
export interface ExtractionRepository {
    extract(file: { mimeType: string; base64: string; }): Promise<ExtractedContent>;
}

export interface DocumentRepository {
    save(userId: string, record: DocumnetRecord): Promise<void>;
}



//domain logic

export function buildUniversalId(
    userId:string,
    driveFileId: string,
): string{
    return `${userId}_${driveFileId}`;
}

//after the file is uploaded
export class ProcessUploadDocument {
    
    constructor (
        private readonly extraction: ExtractionRepository,
        private readonly documents: DocumentRepository,
    ) {}


    async execute(input: {
        userId: string;
        driveFileId:string;
        mimeType: string;
        base64: string;
    }): Promise<DocumnetRecord> {
        const {userId,driveFileId,mimeType,base64} = input;

        const base={
            universalId: buildUniversalId(userId, driveFileId),
            driveFileId
        };

        //mark as processing
        await this.documents.save(userId, {...base, status: "processing"});

        try {
            //ask backend to extract
            const content = await this.extraction.extract({mimeType, base64});

            //save the finished result
            const record: DocumnetRecord = {
                ...base,
                status: "done",
                content,
                createdAt: Date.now(),
            };
            await this.documents.save(userId, record);
            return record;
        } catch (e) {
            //extraction failed but the drive upload is unrelated
            const record: DocumnetRecord = { ...base, status: "failed"};
            await this.documents.save(userId, record);
            return record;;
        }
    }
}