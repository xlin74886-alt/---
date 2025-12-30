/**
 * 时间轴工具类 - 用于处理时间轴相关的时间和像素计算
 */
export default class TimelineUtils {
    // 基础单位和缩放相关常量
    private static readonly BASE_UNIT_FACTOR = 16; // 基础单位倍数
    private static readonly SECONDS_PER_MINUTE = 60;
    private static readonly TIMELINE_SCALE_FACTOR = 5; // 时间线缩放因子

    /**
     * 格式化时间（秒）为显示格式
     * @param seconds 秒数
     * @param showMilliseconds 是否显示毫秒
     * @param zoomLevel 当前缩放级别
     * @returns 格式化的时间字符串 (mm:ss[.xx])
     */
    public static formatTime(seconds: number, showMilliseconds: boolean = false, zoomLevel: number = 1): string {
        const mins = Math.floor(seconds / this.SECONDS_PER_MINUTE);
        const secs = seconds - mins * this.SECONDS_PER_MINUTE;
        const secsInteger = Math.floor(secs);
        
        if (zoomLevel >= 8 || showMilliseconds) {
            return `${mins.toString().padStart(2, '0')}:${secs.toFixed(2).padStart(5, '0')}`;
        } else {
            return `${mins.toString().padStart(2, '0')}:${secsInteger.toString().padStart(2, '0')}`;
        }
    }

    /**
     * 计算时间轴刻度
     * @param zoomLevel 缩放级别
     * @returns 时间轴刻度值
     */
    public static calculateGraduation(zoomLevel: number): number {
        return Math.pow(2, Math.floor(Math.log2(zoomLevel)));
    }

    /**
     * 计算刻度单位大小（像素）
     * @param baseUnit 基础单位
     * @param graduation 刻度值
     * @returns 刻度单位像素大小
     */
    public static calculateGraduationUnit(baseUnit: number, graduation: number): number {
        return baseUnit / graduation;
    }

    /**
     * 根据缩放级别计算基础单位
     * @param zoomLevel 缩放级别
     * @returns 基础单位大小
     */
    public static calculateBaseUnit(zoomLevel: number): number {
        return this.BASE_UNIT_FACTOR * zoomLevel;
    }

    /**
     * 计算时间轴刻度数组
     * @param graduation 刻度值
     * @param baseUnit 基础单位
     * @param formatTimeFn 时间格式化函数
     * @param totalSeconds 总秒数（默认30分钟）
     * @returns 刻度数组，包含left位置和时间文本
     */
    public static calculateTicks(
        graduation: number, 
        baseUnit: number, 
        formatTimeFn: (seconds: number) => string,
        totalSeconds: number = 20 * 60
    ): Array<{left: string, time: string}> {
        const interval = this.SECONDS_PER_MINUTE / graduation;
        const ticks = [];
        
        for(let s = 0; s <= totalSeconds; s += interval) {
            ticks.push({
                left: (s / this.SECONDS_PER_MINUTE * baseUnit * this.TIMELINE_SCALE_FACTOR) + 'px',
                time: formatTimeFn(s),
            });
        }
        
        return ticks;
    }

    /**
     * 将时间（秒）转换为像素位置
     * @param timeInSeconds 时间（秒）
     * @param baseUnit 基础单位
     * @returns 像素位置
     */
    public static secToPixel(timeInSeconds: number, baseUnit: number): number {
        return timeInSeconds * this.getPixelsPerSecond(baseUnit);
    }

    /**
     * 将像素位置转换为时间（秒）
     * @param pixels 像素位置
     * @param baseUnit 基础单位
     * @returns 时间（秒）
     */
    public static pixelToSec(pixels: number, baseUnit: number): number {
        return pixels / this.getPixelsPerSecond(baseUnit);
    }

    /**
     * 获取每秒对应的像素数
     * @param baseUnit 基础单位
     * @returns 每秒像素数
     */
    public static getPixelsPerSecond(baseUnit: number): number {
        return (baseUnit * this.TIMELINE_SCALE_FACTOR) / this.SECONDS_PER_MINUTE;
    }

    /**
     * 将时间对齐到指定精度
     * @param timeInSeconds 时间（秒）
     * @param precision 精度（默认0.1秒）
     * @returns 对齐后的时间
     */
    public static alignTimeToGrid(timeInSeconds: number, precision: number = 0.1): number {
        return Math.round(timeInSeconds / precision) * precision;
    }

    /**
     * 计算时间指针位置
     * @param timeInSeconds 时间（秒）
     * @param baseUnit 基础单位
     * @returns 指针的像素位置
     */
    public static updateIndexPosition(
        timeInSeconds: number,
        baseUnit: number,
    ) {
        const precision = 0.1;
        const alignedTime = this.alignTimeToGrid(timeInSeconds, precision);
        const alignedPixel = this.secToPixel(alignedTime, baseUnit);
        
        return [alignedTime, alignedPixel]
    }
} 