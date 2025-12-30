import type { CourseVO } from "../models/core/VO/CourseVO";
import DBStorage from "./DBStorage";

export default class CourseStorage extends DBStorage {
    private static instance: CourseStorage;
    private readonly STORE_NAME = 'courses';

    private constructor() {
        super('course_db', 1);
    }

    public static getInstance(): CourseStorage {
        if (!CourseStorage.instance) {
            CourseStorage.instance = new CourseStorage();
        }
        return CourseStorage.instance;
    }

    async initialize(): Promise<void> {
        await this.open([this.STORE_NAME]);
    }

    async addCourse(course: CourseVO): Promise<void> {
        await this.add(this.STORE_NAME, course);
    }

    async getCourse(id: string): Promise<CourseVO | null> {
        return await this.get<CourseVO>(this.STORE_NAME, id);
    }

    async updateCourse(course: CourseVO): Promise<void> {
        await this.update(this.STORE_NAME, course);
    }

    async deleteCourse(id: string): Promise<void> {
        await this.delete(this.STORE_NAME, id);
    }

    async getAllCourses(): Promise<CourseVO[]> {
        return await this.getAll<CourseVO>(this.STORE_NAME);
    }
}
