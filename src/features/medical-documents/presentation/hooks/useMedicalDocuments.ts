
import { useCallback, useEffect, useState } from "react";

import * as DocumentPicker from "expo-document-picker";

import { MedicalDocument, isExtractionStuck } from "../../domain/MedicalDocument";
import { medicalDocumentRepository } from "../../data/BackendMedicalDocumentRepository";



const MAX_FILE_SIZE = 20 * 1024 * 1024; //20MB

const ALLOWED_MIME_TYPES = [
    "application/pdf",
    "image/jpeg",
    "image/png",
    "image/webp",
    "application/msword",
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
];

export function useMedicalDocuments() {
    const [documents, setDocuments] = useState<MedicalDocument[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [isUploading, setIsUploading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    
    const loadDocuments = useCallback(async () => {
        setError(null);
        setIsLoading(true);
        const docs = await medicalDocumentRepository.getDocuments();
        setDocuments(docs);
        setIsLoading(false);
    }, []);

    
    const uploadDocument = useCallback(async () => {
        setError(null);

        try {
            const result = await DocumentPicker.getDocumentAsync({
                type: [
                    "application/pdf",
                    "image/*",
                    "application/msword",
                    "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
                ],
                copyToCacheDirectory: true,
                multiple: false,
            });

            if (result.canceled) {
                return;
            }

            const selectedFile = result.assets[0];

            if (!selectedFile) {
                throw new Error("No document was selected.");
            }

            if (
                selectedFile.mimeType &&
                !ALLOWED_MIME_TYPES.includes(selectedFile.mimeType) &&
                !selectedFile.mimeType.startsWith("images/")
            ) {
                throw new Error("This file type is not supported.");
            }

            if (selectedFile.size && selectedFile.size > MAX_FILE_SIZE) {
                throw new Error("The maximum supported file size is 20 MB.");
            }

            if (!selectedFile.mimeType) {
                throw new Error("Could not determine the file type.");
            }

            setIsUploading(true);

            await medicalDocumentRepository.uploadDocument(
                selectedFile.uri,
                selectedFile.name,
                selectedFile.mimeType
            );

            await loadDocuments();
        } catch (err) {
            setError(
                err instanceof Error
                    ? err.message
                    : "Document upload failed."
            );
        } finally {
            setIsUploading(false);
        }
    }, [loadDocuments]);

    const deleteDocument = useCallback(async (documentId: string) => {
        setError(null);

        try {
            await medicalDocumentRepository.deleteDocument(documentId);

            setDocuments(current =>
                current.filter(document => document.id !== documentId)
            );
        } catch (err) {
            setError(
                err instanceof Error
                    ? err.message
                    : "Could not delete the document."
            );
        }
    }, []);

    const openDocument = useCallback(async (document: MedicalDocument) => {
        setError(null);

        try {
            await medicalDocumentRepository.downloadAndShareDocument(document);
        } catch (err) {
            setError(
                err instanceof Error
                    ? err.message
                    : "Could not open the document."
            );
        }
    }, []);

    const retryExtraction = useCallback(async (documentId: string) => {
        //change it to processing right away
        setDocuments(prev =>
            prev.map(d =>
                d.id === documentId
                ? {...d, status: "processing", modifiedTime: new Date().toISOString()}
                : d
            )
        );

        try {
            const updated = await medicalDocumentRepository.retryExtraction(documentId);
            setDocuments(prev => prev.map(d => (d.id === documentId ? updated : d)));
        } catch (e) {
            setError("Could not retry extraction. please try again!!")
            await loadDocuments();  //go back to the real state from the server
        }
    }, [loadDocuments]);


    // True while at least one document is still being processed (and isn't stuck).
    const hasProcessing = documents.some(
        d => d.status === "processing" && !isExtractionStuck(d)
    );

    useEffect(() => {
        if (!hasProcessing) return; // nothing to wait for, so no timer

        const timer = setInterval(async () => {
            try {
                // Quiet refresh: we call the repository directly instead of
                // loadDocuments(), so the pull-to-refresh spinner doesn't flash.
                setDocuments(await medicalDocumentRepository.getDocuments());
            } catch {
                // Ignore: the next tick will try again.
            }
        }, 5000);

        return () => clearInterval(timer); // stops when the list changes or the screen closes
    }, [hasProcessing]);




    useEffect(() => {
        void loadDocuments();
    }, [loadDocuments]);

    return {
        documents,
        isLoading,
        isUploading,
        error,
        uploadDocument,
        deleteDocument,
        openDocument,
        loadDocuments,
        retryExtraction,
    };
}