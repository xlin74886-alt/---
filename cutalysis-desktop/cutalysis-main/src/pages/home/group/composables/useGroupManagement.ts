import { reactive, type Ref } from 'vue'
import type { Group } from '../types'

export default function useGroupManagement(selectedGroup: Ref<Group | null>) {
    // 管理相关的状态
    const managementState = reactive({
        groupName: '',
        groupDescription: '',
        groupAvatar: '',
        isPublic: false,
        isEditing: false,
        isDeleteDialogVisible: false,
    })

    // 管理相关方法
    function editGroup() {
        if (selectedGroup.value) {
            managementState.groupName = selectedGroup.value.name
            managementState.groupDescription = selectedGroup.value.description || ''
            managementState.isEditing = true
        }
    }

    function saveGroup() {
        if (selectedGroup.value) {
            selectedGroup.value.name = managementState.groupName
            selectedGroup.value.description = managementState.groupDescription
            managementState.isEditing = false
            console.log('保存小组设置:', selectedGroup.value)
        }
    }

    function cancelEdit() {
        managementState.isEditing = false
        managementState.groupName = ''
        managementState.groupDescription = ''
    }

    function deleteGroup() {
        console.log('删除小组')
        // 这里可以删除小组
    }

    function transferOwnership() {
        console.log('转让所有权')
        // 这里可以转让小组所有权
    }

    return {
        // 状态
        managementState,
        
        // 方法
        editGroup,
        saveGroup,
        cancelEdit,
        deleteGroup,
        transferOwnership,
    }
} 