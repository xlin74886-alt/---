<script setup lang="ts">
import { useRouter } from 'vue-router'
import personIcon from '@/assets/icons/settings/person.svg'
import modelIcon from '@/assets/icons/settings/model.svg'
import summaryIcon from '@/assets/icons/settings/summary.svg'
import systemIcon from '@/assets/icons/settings/system.svg'
import aboutIcon from '@/assets/icons/settings/about.svg'
import useUserStore from '@/store/useUserStore'

const router = useRouter()
router.push('/settings/person')

const settingGroup = [
    [
        {
            name: '个人资料',
            icon: personIcon,
            path: '/settings/person'
        }
    ], [
        {
            name: '模型',
            icon: modelIcon,
            path: '/settings/model'
        },
        {
            name: '视频总结',
            icon: summaryIcon, 
            path: '/settings/summary'
        }
    ], [
        {
            name: '系统和性能',
            icon: systemIcon,
            path: '/settings/system'
        },
        {
            name: '关于',
            icon: aboutIcon,
            path: '/settings/about'
        }
    ]
]

const logout = () => {
    useUserStore().logout()
    router.replace('/home/login')
}
</script>
<template>
    <div class="flex h-full w-full overflow-hidden">
        <!-- 左侧设置导航栏 -->
        <div class="w-64 bg-gray-900 border-r border-white/10 flex flex-col p-4">
            
            <!-- 设置导航区域 -->
            <div class="flex-grow overflow-y-auto">
                <div class="flex flex-col space-y-4">
                    <div v-for="(group, groupIndex) in settingGroup" :key="groupIndex" class="flex flex-col">
                        <div v-for="item in group" :key="item.path" 
                            class="flex items-center gap-4 px-4 py-2 rounded-md hover:bg-gray-800 text-gray-300 cursor-pointer transition-colors"
                            :class="{'bg-gray-800 text-white': $route.path === item.path}"
                            @click="router.push(item.path)"
                        >
                            <div class="w-5 h-5 flex items-center justify-center">
                                <img :src="item.icon" />
                            </div>
                            <div class="text-sm">{{ item.name }}</div>
                        </div>
                    </div>
                </div>
            </div>
            
            <!-- 退出登录按钮 -->
            <t-button text="退出登录" color="var(--color-indigo-500)"
                @click="logout"
            ></t-button>
        </div>
        
        <!-- 主内容区 -->
        <div class="flex-grow">
            <router-view />
        </div>
    </div>
</template>
