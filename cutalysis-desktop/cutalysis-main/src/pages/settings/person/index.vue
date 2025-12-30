<script setup lang="ts">
import { reactive, ref } from 'vue'
import SettingPage from '@/views/Setting/SettingPage.vue'
import { SettingType, type SettingVO } from '@/models/core/VO/SettingVO'
import useUserStore from '@/store/useUserStore'

const { userInfo } = useUserStore()
const isDevMode = ref(false)

// 切换开发模式
const toggleDevMode = () => {
    isDevMode.value = !isDevMode.value
}

// 注销账号
const deleteAccount = () => {
    if (confirm('确定要注销账号吗？此操作不可撤销。')) {
        // 执行注销逻辑
        console.log('注销账号')
    }
}
const setting = reactive<SettingVO>({
    title: '个人资料',
    description: '管理您的个人信息和账户设置',
    groups: [
        {
            title: '账号信息',
            active: true,
            items: [
                {
                    title: '头像',
                    type: SettingType.AVATAR,
                    value: userInfo!.avatar,
                    active: true,
                },
                {
                    title: '名称',
                    type: SettingType.TEXT,
                    value: userInfo!.username,
                    active: true,
                },
                {
                    title: '密码',
                    type: SettingType.LINK,
                    active: true,
                    value: () => {
                        console.log('密码')
                    },
                },
            ]
        },
        {
            title: '用户体验改进',
            active: true,
            items: [
                {
                    title: '角色',
                    type: SettingType.SELECT,
                    value: userInfo!.role,
                    active: true,
                    options: [
                        {
                            name: '学生',
                            value: 'student'
                        },
                        {
                            name: '教师',
                            value: 'teacher'
                        },
                        {
                            name: '管理员',
                            value: 'admin'
                        }
                    ]
                },
                {
                    title: '开发模式',
                    type: SettingType.SWITCH,
                    switchValue: isDevMode.value,
                    active: true,
                    switchCallback: toggleDevMode,
                }
            ]
        },
        {
            title: '危险区域',
            active: true,
            items: [
                {
                    title: '注销账号',
                    description: '永久删除您的账户和所有数据',
                    type: SettingType.LINK,
                    active: true,
                    value: () => {
                        console.log('注销账号')
                    },
                }
            ]
        }
    ]
})
</script>

<template>
    <SettingPage :setting="setting" />
</template>