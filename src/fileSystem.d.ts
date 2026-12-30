interface FolderPermission {
  mode: 'read' | 'readwrite';
}

interface FileSystemHandle {
  queryPermission?(options: FolderPermission): Promise<PermissionState>;
  requestPermission?(options: FolderPermission): Promise<PermissionState>;
}

interface Window {
  showDirectoryPicker?(
    options: FolderPermission & { id?: string; startIn?: string },
  ): Promise<FileSystemDirectoryHandle>;
}
