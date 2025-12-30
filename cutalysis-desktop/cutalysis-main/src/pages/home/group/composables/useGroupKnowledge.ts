import { reactive, type Ref } from 'vue'
import type { Group } from '../types'

export default function useGroupKnowledge(selectedGroup: Ref<Group | null>) {
    // 知识库相关的状态
    const knowledgeState = reactive({
        searchText: '',
        selectedItems: new Set<string>(),
        isUploadDialogVisible: false,
        sortType: '名称',
    })

    // 知识库相关方法
    function addKnowledge() {
        console.log('添加知识')
        // 这里可以打开添加知识对话框
    }

    function uploadFile() {
        console.log('上传文件')
        // 这里可以打开文件上传对话框
    }

    function deleteKnowledge() {
        console.log('删除知识')
        // 这里可以删除选中的知识
    }

    function searchKnowledge() {
        console.log('搜索知识')
        // 这里可以搜索知识
    }

    return {
        // 状态
        knowledgeState,
        
        // 方法
        addKnowledge,
        uploadFile,
        deleteKnowledge,
        searchKnowledge,
    }
} 