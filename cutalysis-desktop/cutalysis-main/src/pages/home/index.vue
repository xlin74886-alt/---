<template>
    <div class="flex h-full w-full overflow-hidden">
        <!-- 左侧功能区 -->
        <div class="w-64 bg-gray-900 border-r border-white/10 flex flex-col gap-8 p-4 -ml-64 transition-all duration-300"
            :class="{ 'ml-0': isSidebarOpen }"
        >
            <!-- 用户账号区域 -->
            <div class="p-4 rounded-md bg-gray-800">
                <div class="flex items-center gap-4">
                    <div class="w-12 h-12 rounded-full bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center overflow-hidden">
                        <img :src="userStore.userInfo?.avatar" class="w-full h-full object-cover"/>
                    </div>
                    <div>
                        <div class="text-white font-medium">{{ userStore.userInfo?.username }}</div>
                        <div class="text-gray-400 text-xs">{{ userStore.userInfo?.role === 'student' ? '学生' : '教师' }}</div>
                    </div>
                </div>
            </div>

            <t-button text="新建课程" color="linear-gradient(45deg, var(--color-blue-500), var(--color-purple-600))"
                :pre="add"
                @click="onCreateCourseBtnClick"
            ></t-button>
            
            <!-- 导航区域 -->
            <div class="flex-grow overflow-y-auto">
                <div class="flex flex-col gap-4">
                    <div v-for="(item, index) in navList" :key="index"
                        class="flex items-center gap-4 px-4 py-2 rounded-md cursor-pointer transition-colors"
                        :class="route.path === item.path ? 'bg-gray-800 text-white' : 'hover:bg-gray-800 text-gray-300'"
                        @click="onNavClick(item.path)"
                    >
                        <div class="w-5 h-5 flex items-center justify-center">
                            <img :src="item.icon"/>
                        </div>
                        <div class="text-sm">{{ item.name }}</div>
                    </div>
                </div>
            </div>
        </div>
        
        <!-- 主内容区 -->
        <div class="flex-grow ">
            <router-view />
        </div>
    </div>
</template>

<script setup lang="ts">
import { useRoute, useRouter } from 'vue-router';
import add from '@/assets/icons/add.png'
import useHome from './useHome';
import { computed } from 'vue';
import useUserStore from '@/store/useUserStore';
const route = useRoute()
const router = useRouter()
const userStore = useUserStore()
const isSidebarOpen = computed(() => route.path !== '/home/login')

router.replace(localStorage.getItem('token') ? '/home/main' : '/home/login')
const {
    navList,
    onNavClick,
    onCreateCourseBtnClick,
} = useHome()
</script>

<style scoped>
/* 自定义滚动条样式 */
::-webkit-scrollbar {
    width: 6px;
}

::-webkit-scrollbar-track {
    background: transparent;
}

::-webkit-scrollbar-thumb {
    background: #4a4d57;
    border-radius: 3px;
}

::-webkit-scrollbar-thumb:hover {
    background: #5a5d67;
}
</style>