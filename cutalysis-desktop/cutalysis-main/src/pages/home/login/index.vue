<template>
    <div class="flex-grow p-4 flex flex-col items-center justify-center h-screen">
        <div class="w-full max-w-md bg-gray-900 rounded-lg p-8 shadow-lg border border-white/10">
            <div class="text-white text-2xl font-medium text-center mb-2">欢迎使用 万相教析</div>
            <div class="text-gray-400 text-center mb-8">请登录您的账户</div>
            
            <!-- 登录表单 -->
            <div class="space-y-6">
                <!-- 用户名输入框 -->
                <div class="space-y-2">
                    <label for="username" class="block text-sm font-medium text-gray-300">用户名</label>
                    <div class="relative">
                        <div class="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" class="w-5 h-5 text-gray-400">
                                <path fill-rule="evenodd" d="M7.5 6a4.5 4.5 0 119 0 4.5 4.5 0 01-9 0zM3.751 20.105a8.25 8.25 0 0116.498 0 .75.75 0 01-.437.695A18.683 18.683 0 0112 22.5c-2.786 0-5.433-.608-7.812-1.7a.75.75 0 01-.437-.695z" clip-rule="evenodd" />
                            </svg>
                        </div>
                        <input v-model="username" id="username" name="username" type="text"
                            class="block w-full pl-10 pr-3 py-2 border border-gray-700 rounded-md bg-[#2a2d35] text-white placeholder-gray-400
                                focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                                placeholder="请输入用户名">
                    </div>
                </div>
                
                <!-- 密码输入框 -->
                <div class="space-y-2">
                    <label for="password" class="block text-sm font-medium text-gray-300">密码</label>
                    <div class="relative">
                        <div class="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" class="w-5 h-5 text-gray-400">
                                <path fill-rule="evenodd" d="M12 1.5a5.25 5.25 0 00-5.25 5.25v3a3 3 0 00-3 3v6.75a3 3 0 003 3h10.5a3 3 0 003-3v-6.75a3 3 0 00-3-3v-3c0-2.9-2.35-5.25-5.25-5.25zm3.75 8.25v-3a3.75 3.75 0 10-7.5 0v3h7.5z" clip-rule="evenodd" />
                            </svg>
                        </div>
                        <input v-model="password" id="password" name="password" type="password"
                            class="block w-full pl-10 pr-3 py-2 border border-gray-700 rounded-md bg-[#2a2d35] text-white placeholder-gray-400
                                focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                                placeholder="请输入密码">
                    </div>
                </div>
                
                <t-button text="登录 / 注册" color="linear-gradient(45deg, var(--color-blue-500), var(--color-purple-600))"
                    @click="onSubmit" />
                
                <!-- 错误提示 -->
                <div v-if="errorMessage" class="mt-2 text-center text-red-500 text-sm">
                    {{ errorMessage }}
                </div>
            </div>
        </div>
    </div>
</template>
<script setup lang="ts">
import { getUserInfo, postUserLogin } from '@/service/userService';
import { useBus } from '@/store/useBus';
import useUserStore from '@/store/useUserStore';
import { ref } from 'vue';
import { useRouter } from 'vue-router';

const username = ref('');
const password = ref('');
const errorMessage = ref(''); // 错误提示信息
const bus = useBus()
const router = useRouter()
const userStore = useUserStore()

function onSubmit() {
    errorMessage.value = '';

    if (!username.value.trim()) {
        errorMessage.value = '请输入用户名';
        return;
    }

    if (!password.value.trim()) {
        errorMessage.value = '请输入密码';
        return;
    }

    if (password.value.trim().length < 6) {
        errorMessage.value = '密码长度不能少于6位';
        return;
    }

    
    postUserLogin(username.value, password.value).then(res => {
        localStorage.setItem('token', res.data.token)
        getUserInfo().then(res => {
            userStore.login(res.data)
            bus.emit('message', '登录成功！')
            router.replace('/home/main')
        })
    })
};
</script>
<style lang="">
    
</style>