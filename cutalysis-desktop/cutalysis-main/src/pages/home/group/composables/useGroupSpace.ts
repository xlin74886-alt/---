import { reactive, type Ref } from 'vue'
import type { Group } from '../types'

export default function useGroupSpace(selectedGroup: Ref<Group | null>) {
    // 空间相关的状态
    const spaceState = reactive({
        searchText: '',
        selectedItems: new Set<string>(),
        isCreateDialogVisible: false,
        viewMode: 'grid', // 'grid' | 'list'
    })

    // 空间相关方法
    function createSpace() {
        console.log('创建空间')
        // 这里可以打开创建空间对话框
    }

    function deleteSpace() {
        console.log('删除空间')
        // 这里可以删除选中的空间
    }

    function shareSpace() {
        console.log('分享空间')
        // 这里可以分享空间
    }

    function toggleViewMode() {
        spaceState.viewMode = spaceState.viewMode === 'grid' ? 'list' : 'grid'
    }

    return {
        // 状态
        spaceState,
        
        // 方法
        createSpace,
        deleteSpace,
        shareSpace,
        toggleViewMode,
    }
} 