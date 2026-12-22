import React from "react";

import {
    ActivityIndicator,
    Alert,
    FlatList,
    Pressable,
    RefreshControl,
    SafeAreaView,
    StyleSheet,
    Text,
    View,
} from "react-native";

import { MaterialCommunityIcons } from "@expo/vector-icons";

import { useMedicalDocuments } from "../hooks/useMedicalDocuments";
import { DocumentListItem } from "../components/DocumentListItem";

export function MedicalDocumentsScreen() {
    const {
        documents,
        isLoading,
        isUploading,
        error,
        uploadDocument,
        deleteDocument,
        openDocument,
        loadDocuments,
        retryExtraction,
    } = useMedicalDocuments();

    function confirmDelete(documentId:string, name:string) {
        Alert.alert(
            "Delete document",
            `Are you sure you want to permanently delete "${name}"`,
            [
                {
                    text: "Cancel",
                    style: "cancel",
                },
                {
                    text: "Delete",
                    style: "destructive",
                    onPress: () => {
                        void deleteDocument(documentId);
                    },
                },
            ]
        );
    }

    const isFirstLoad = isLoading && documents.length === 0;

    return (
        <SafeAreaView style={styles.container}>
            <View style={styles.header}>
                <Text style={styles.title}>Medical Documents</Text>
            </View>

            {error && (
                <View style={styles.errorContainer}>
                    <Text style={styles.errorText}>{error}</Text>
                </View>
            )}

            <Pressable
                style={[styles.uploadButton, isUploading && styles.disabledButton]}
                onPress={() => void uploadDocument()}
                disabled={isUploading}
            >
                {isUploading ? (
                    <>
                        <ActivityIndicator color="#FFFFFF" />
                        <Text style={styles.primaryButtonText}>Uploading document...</Text>
                    </>
                ) : (
                    <>
                        <MaterialCommunityIcons
                            name="cloud-upload-outline"
                            size={23}
                            color="#FFFFFF"
                        />
                        <Text style={styles.primaryButtonText}>Upload Document</Text>
                    </>
                )}
            </Pressable>

            <View style={styles.sectionHeader}>
                <Text style={styles.sectionTitle}>Your Documents</Text>
                <Text style={styles.documentCount}>{documents.length} files</Text>
            </View>

            {isFirstLoad ? (
                <View style={styles.centered}>
                    <ActivityIndicator size="large" color="#2563EB" />
                    <Text style={styles.loadingText}>Loading documents...</Text>
                </View>
            ) : (
                <FlatList
                    data={documents}
                    keyExtractor={item => item.id}
                    renderItem={({ item }) => (
                        <DocumentListItem
                            document={item}
                            onOpen={() => void openDocument(item)}
                            onDelete={() => confirmDelete(item.id, item.name)}
                            onRetry={() => void retryExtraction(item.id)}
                        />
                    )}
                    contentContainerStyle={styles.listContent}
                    refreshControl={
                        <RefreshControl
                            refreshing={isLoading}
                            onRefresh={() => void loadDocuments()}
                        />
                    }
                    ListEmptyComponent={
                        <View style={styles.emptyContainer}>
                            <MaterialCommunityIcons
                                name="file-document-outline"
                                size={58}
                                color="#9CA3AF"
                            />
                            <Text style={styles.emptyTitle}>No documents yet</Text>
                            <Text style={styles.emptyDescription}>
                                Upload your first medical document to see it here.
                            </Text>
                        </View>
                    }
                />
            )}
        </SafeAreaView>
    );
}



const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: "#F9FAFB",
        padding: 18,
    },
    centered: {
        flex: 1,
        justifyContent: "center",
        alignItems: "center",
        backgroundColor: "#F9FAFB",
        padding: 20,
    },
    loadingText: {
        marginTop: 12,
        color: "#6B7280",
    },
    title: {
        fontSize: 23,
        fontWeight: "700",
        color: "#111827",
        marginTop: 12,
    },
    primaryButtonText: {
        color: "#FFFFFF",
        fontSize: 15,
        fontWeight: "600",
    },
    header: {
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        marginBottom: 22,
    },
    uploadButton: {
        backgroundColor: "#2563EB",
        padding: 15,
        borderRadius: 10,
        flexDirection: "row",
        justifyContent: "center",
        alignItems: "center",
        gap: 10,
    },
    disabledButton: {
        opacity: 0.65,
    },
    sectionHeader: {
        flexDirection: "row",
        justifyContent: "space-between",
        alignItems: "center",
        marginTop: 28,
        marginBottom: 14,
    },
    sectionTitle: {
        fontSize: 17,
        fontWeight: "700",
        color: "#111827",
    },
    documentCount: {
        fontSize: 13,
        color: "#6B7280",
    },
    listContent: {
        paddingBottom: 25,
        flexGrow: 1,
    },
    emptyContainer: {
        flex: 1,
        justifyContent: "center",
        alignItems: "center",
        paddingHorizontal: 30,
        paddingVertical: 60,
    },
    emptyTitle: {
        fontSize: 17,
        fontWeight: "600",
        color: "#374151",
        marginTop: 12,
    },
    emptyDescription: {
        color: "#6B7280",
        textAlign: "center",
        marginTop: 7,
        lineHeight: 20,
    },
    errorContainer: {
        backgroundColor: "#FEE2E2",
        padding: 12,
        borderRadius: 8,
        marginBottom: 12,
    },
    errorText: {
        color: "#B91C1C",
        fontSize: 13,
        textAlign: "center",
    },
});
