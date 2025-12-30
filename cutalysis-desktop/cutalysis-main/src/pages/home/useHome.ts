import useProjectManager from '@/store/useCourseStore';
import { useRouter } from 'vue-router';
import home from '@/assets/icons/topbar/home.png'
import group from '@/assets/icons/group.png'
import cloud from '@/assets/icons/cloud.png'

export default function useHome() {
    const pm = useProjectManager()
    const router = useRouter()

    const navList = [
        {
            name: '首页',
            path: '/home/main',
            icon: home,
        },
        {
            name: '小组',
            path: '/home/group',
            icon: group,
        },
        {
            name: '空间',
            path: '/home/space',
            icon: cloud,
        }
    ]

    return {
        navList,
        onNavClick,
        onCreateCourseBtnClick,
    }

    function onNavClick(path: string) {
        router.push(path)
    }

    async function onCreateCourseBtnClick() {
        await pm.createCourse()
    }
}
