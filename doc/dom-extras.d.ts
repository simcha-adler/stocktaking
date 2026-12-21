/** ממשקים שהקוד כבר קורא להם, ואין להם טיפוס ב-lib הסטנדרטי. */

interface BeforeInstallPromptEvent extends Event {
    prompt(): Promise<void>;
    userChoice: Promise<{ outcome: 'accepted' | 'dismissed', platform: string }>;
}

interface FileSystemHandle {
    queryPermission(descriptor?: { mode?: 'read' | 'readwrite' }): Promise<PermissionState>;
    requestPermission(descriptor?: { mode?: 'read' | 'readwrite' }): Promise<PermissionState>;
}

interface Navigator {
    standalone?: boolean;
}

interface Window {
    showOpenFilePicker?(options?: {
        multiple?: boolean
        types?: { description?: string, accept: Record<string, string[]> }[]
    }): Promise<FileSystemFileHandle[]>
    showSaveFilePicker?(options?: {
        suggestedName?: string,
        types?: Array<{ description?: string, accept: Record<string, string[]> }>,
    }): Promise<FileSystemFileHandle>;
    webkitAudioContext?: typeof AudioContext;
}

declare module '*.css' {}
