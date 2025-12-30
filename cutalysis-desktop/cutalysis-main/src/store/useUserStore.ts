import type { UserInfoDTO } from "@/models/core/DTO/UserServiceDTO";
import { baseWebDav } from "@/service/http";
import { defineStore } from "pinia";
import { ref } from "vue";

export default defineStore('useUserStore', () => {
    const userInfo = ref<UserInfoDTO|undefined>()

    return {
        userInfo,
        login,
        logout
    }

    function login(info: UserInfoDTO) {
        userInfo.value = info
        userInfo.value.avatar = baseWebDav + userInfo.value.avatar
    }

    function logout() {
        userInfo.value = undefined
    }
})