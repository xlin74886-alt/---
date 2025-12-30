import type { GlobalClickId, LoadingId } from "./Ids"

export default interface EventSignature {
    globalClick(id: GlobalClickId): void

    showLoading(id: LoadingId, text: string): void

    closeLoading(id: LoadingId): void

    deleteMedia(): void

    controlVideoOverlay(show: boolean): void

    syncTime(time: number, play?: boolean): void

    clipDragStart(id: string): void

    clipDragEnd(): void

    clipDragOver(e: DragEvent): void

    gapHighlight(index: number): void

    dropCompleted(): void

    message(
        content: string,
        type?: 'success' | 'error' | 'warning'
    ): void

    resetPlayer(): void

    courseNameChanged(courseId: string, newName: string): void

    tabChanged(tabIndex: number): void

    setLinePanel(bool: boolean): void

    positioningVideoTime(path: string, time: number): void
}