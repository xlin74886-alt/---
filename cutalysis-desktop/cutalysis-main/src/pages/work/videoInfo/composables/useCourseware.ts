import { onMounted, ref } from 'vue';
import useCheckDetailData from './useCheckDetailData';
import { getVideoDownloadPPTUrl, postVideoGeneratePPT } from '@/service/videoService';

export default function useCourseware() {
    const { checkDetailData } = useCheckDetailData('ppt', 'ppt', postVideoGeneratePPT)

    const pptx = ref('')


    checkDetailData().then(async res => {
        if (res) {
            pptx.value = getVideoDownloadPPTUrl(res)
        }
    })
    
    onMounted(() => {
        // pptView
    })

    return {
        pptx
    }
}
