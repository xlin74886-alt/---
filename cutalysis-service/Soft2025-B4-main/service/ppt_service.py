from selenium import webdriver
from selenium.webdriver.edge.options import Options
from selenium.webdriver.common.by import By
from selenium.webdriver import Keys, ActionChains
from selenium.webdriver.support.ui import WebDriverWait
from selenium.webdriver.edge.service import Service
from selenium.webdriver.support import expected_conditions as EC
import time
import random
from pathlib import Path
import json
from pptx import Presentation
from utils.prompts import pptGenerate
import aspose.slides as slides


class PPTService:
    def __init__(self, driver=None):
        self.driver = driver
        self.PROJECT_ROOT = Path(__file__).parent.parent.absolute()
        self.CACHE_DIR = self.PROJECT_ROOT / "user_data" / "cache"
        self.PPT_DIR = self.PROJECT_ROOT / "user_data" / "PPT"
        
        # 确保目录存在
        self.CACHE_DIR.mkdir(parents=True, exist_ok=True)
        self.PPT_DIR.mkdir(parents=True, exist_ok=True)
        
        # 准备浏览器环境
        self.prepare_browser()

    def prepare_browser(self):
        """准备浏览器环境：初始化浏览器、登录网站、创建新页面"""
        try:
            print("正在初始化浏览器...")
            # 初始化Edge浏览器
            service = Service("bin/msedgedriver.exe")
            options = Options()

            # 设置下载目录
            prefs = {
                "download.default_directory": str(self.CACHE_DIR),
                "download.prompt_for_download": False,
                "download.directory_upgrade": True,
                "safebrowsing.enabled": True,
                "profile.default_content_settings.popups": 0,
                "profile.content_settings.exceptions.automatic_downloads.*.setting": 1,
                "profile.default_content_setting_values.automatic_downloads": 1,
            }
            
            options.add_experimental_option('prefs', prefs)

            self.driver = webdriver.Edge(service=service, options=options)
            self.driver.get("https://app.napkin.ai/signout")

            # 等待并点击登录按钮
            login_btn = WebDriverWait(self.driver, 10).until(
                EC.element_to_be_clickable((By.TAG_NAME, "button"))
            )
            login_btn.click()

            # 等待并填写邮箱
            email_input = WebDriverWait(self.driver, 10).until(
                EC.visibility_of_element_located((By.CSS_SELECTOR, 'input[placeholder="Email"]'))
            )
            email_input.send_keys("cshi0652@gmail.com")

            # 填写密码
            password_input = self.driver.find_element(By.CSS_SELECTOR, 'input[placeholder="Password"]')
            password_input.send_keys("0147852369")

            # 点击登录
            self.driver.find_element(By.XPATH, '//button[text()="Sign In"]').click()
            self.driver.implicitly_wait(10)

            # 创建新一页
            button = WebDriverWait(self.driver, 30).until(
                EC.element_to_be_clickable((By.CLASS_NAME, 'button.create_page'))
            )
            button.click()
            self.driver.find_element(By.CLASS_NAME, 'item.document.icon.hoverable').click()

            # 等待加载对话框消失
            WebDriverWait(self.driver, 15).until(
                EC.invisibility_of_element_located((By.CSS_SELECTOR, ".dialog.scrim.weak.dom_capture_all.wait.active"))
            )

            print("浏览器环境准备完成！")
            
        except Exception as e:
            print(f"浏览器环境准备失败: {str(e)}")
            # 清理已创建的资源
            if self.driver:
                try:
                    self.driver.quit()
                except:
                    pass
            raise

    def cleanup_browser(self):
        """清理浏览器资源"""
        if self.driver:
            try:
                self.driver.quit()
                self.driver = None
                print("浏览器已关闭")
            except Exception as e:
                print(f"关闭浏览器时出错: {str(e)}")

    def __del__(self):
        """析构函数：确保浏览器被正确关闭"""
        self.cleanup_browser()

    def generate_single_ppt(self, title, text):
        """生成单个PPT"""
        if not self.driver:
            raise Exception("WebDriver not initialized")
        
        title_p = self.driver.find_element(By.NAME, "title")

        # 输入标题和文本
        ActionChains(self.driver)\
            .move_to_element(title_p).click(title_p)\
            .key_down(Keys.CONTROL).send_keys("a").key_up(Keys.CONTROL)\
            .key_down(Keys.DELETE).key_up(Keys.DELETE)\
            .send_keys(title)\
            .key_down(Keys.ENTER).key_up(Keys.ENTER)\
            .send_keys(text)\
            .key_down(Keys.ENTER).key_up(Keys.ENTER)\
            .key_down(Keys.CONTROL).send_keys("a").key_up(Keys.CONTROL)\
            .perform()

        ActionChains(self.driver).move_to_element(self.driver.find_element(By.NAME, "title")).perform()

        # 点击工具图标
        WebDriverWait(self.driver, 10).until(
            EC.visibility_of_element_located((By.CLASS_NAME, "tool-left-margin-icon"))
        ).click()

        try:
            # 等待建议容器加载
            suggestion_container = WebDriverWait(self.driver, 20).until(
                EC.visibility_of_element_located((By.CLASS_NAME, "suggestion-container"))
            )
            
            # 移动到自动图形根元素
            ActionChains(self.driver) \
                .move_to_element(self.driver.find_element(By.ID, "autographics-root")) \
                .perform()
            
            # 随机选择建议
            for _ in range(random.randint(1, 6)):
                ActionChains(self.driver).key_down(Keys.ARROW_DOWN).key_up(Keys.ARROW_DOWN).perform()

            ActionChains(self.driver).key_down(Keys.ENTER).key_down(Keys.ENTER).perform()
            time.sleep(0.5)
            ActionChains(self.driver).key_down(Keys.ENTER).key_up(Keys.ENTER).perform()

            # 导出PPT
            export = WebDriverWait(self.driver, 20).until(
                EC.visibility_of_element_located((By.CLASS_NAME, "export-selection"))
            )
            ActionChains(self.driver) \
                .move_to_element(export) \
                .perform()
            export.click()

            # 选择PPT格式
            export_type = self.driver.find_element(By.XPATH, '//div[text()="PPT"]')
            ActionChains(self.driver).move_to_element(export_type).perform()
            export_type.click()

            # 下载
            self.driver.find_element(By.CLASS_NAME, "primary.button.icon.download.inverted").click()

            # 关闭导出对话框
            WebDriverWait(self.driver, 20).until(
                EC.visibility_of_element_located((By.CLASS_NAME, "close.icon"))
            ).click()

            time.sleep(0.5)

            ActionChains(self.driver) \
                .key_down(Keys.DELETE).key_up(Keys.DELETE) \
                .perform()
            
            ActionChains(self.driver) \
                .click()\
                .key_down(Keys.CONTROL).send_keys("a").key_up(Keys.CONTROL)\
                .key_down(Keys.DELETE).key_up(Keys.DELETE) \
                .key_down(Keys.CONTROL).send_keys("a").key_up(Keys.CONTROL)\
                .key_down(Keys.DELETE).key_up(Keys.DELETE) \
                .perform()

            time.sleep(1)

            return True

        except Exception as e:
            print(f"Error generating single PPT: {str(e)}")
            raise
            
    def set_ppt_aspect_ratio_16_9(self, ppt_path):
        """通过加长宽度设置PPT比例为16:9
        
        Args:
            ppt_path (Path): PPT文件路径
        """
        try:
            # 使用python-pptx处理PPT
            prs = Presentation(str(ppt_path))
            
            # 获取原始尺寸
            original_width = (prs.slide_width)
            original_height = prs.slide_height
            
            # 计算16:9比例下的新宽度（保持高度不变）
            target_ratio = 16.0 / 9.0
            new_width = original_height * target_ratio # type: ignore
            
            print(f"原始尺寸: {original_width/914400:.2f}\" × {original_height/914400:.2f}\"") # type: ignore
            print(f"目标尺寸: {new_width/914400:.2f}\" × {original_height/914400:.2f}\"") # type: ignore
            print(f"宽度增加: {(new_width - original_width)/914400:.2f}\"") # type: ignore
            
            # 调整每个幻灯片的内容布局
            for slide in prs.slides:
                # 将每个幻灯片的所有形状整体右移 (new_width - original_width)
                offset = int((new_width - original_width) / 2) # type: ignore
                for shape in slide.shapes:
                    # 只移动有位置属性的形状
                    if hasattr(shape, "left"):
                        shape.left += offset # type: ignore 
            
            # 设置新的幻灯片尺寸
            prs.slide_width = int(new_width) # type: ignore
            prs.slide_height = original_height # type: ignore
            
            # 保存修改后的PPT
            prs.save(str(ppt_path))
            
            print(f"Successfully extended width to 16:9 aspect ratio for {ppt_path}")
            
        except Exception as e:
            print(f"Error setting aspect ratio for {ppt_path}: {str(e)}")
            raise
        
    def merge_ppts(self, ppt_files, output_path):
        """Merge multiple PPT files into one using aspose.slides.
        
        Args:
            ppt_files (list): List of paths to PPT files to merge
            output_path (Path): Path where the merged PPT should be saved
        """
        try:
            # 使用第一个文件作为基础
            with slides.Presentation(str(ppt_files[0])) as merged_pres: # type: ignore
                # 合并其他文件
                for ppt_file in ppt_files[1:]:
                    with slides.Presentation(str(ppt_file)) as source_pres: # type: ignore
                        # 克隆每个幻灯片
                        for slide in source_pres.slides:
                            merged_pres.slides.add_clone(slide)
                
                # 保存合并后的PPT
                merged_pres.save(str(output_path), slides.export.SaveFormat.PPTX) # type: ignore
                
            # 使用python-pptx移除水印
            prs = Presentation(str(output_path))
            
            watermark_text = "Evaluation only.\nCreated with Aspose.Slides for Python via .NET"
            
            for slide in prs.slides:
                for shape in slide.shapes:
                    if hasattr(shape, "text") and watermark_text in shape.text: # type: ignore
                        sp = shape._element
                        sp.getparent().remove(sp)
            
            # 保存修改后的PPT
            prs.save(str(output_path))
                
        except Exception as e:
            print(f"Error merging PPTs: {str(e)}")
            raise
            
    def generate_ppt(self, subtitle_file, model="qwen3"):
        """生成PPT"""
        try:
            # 检查浏览器是否已初始化
            if not self.driver:
                self.prepare_browser()
            
            # Process subtitle file
            transcript_text = self.process_subtitle(subtitle_file)
            
            # Generate PPT content using the model
            ppt_content = pptGenerate(transcript_text, model=model)

            # 解析新的文本格式
            sections = []
            lines = [line.strip() for line in ppt_content.strip().split('\n') if line.strip()]  # 过滤空行
            
            # 按照title、text的顺序成对处理
            for i in range(0, len(lines), 2):
                if i + 1 < len(lines):
                    title = lines[i].strip()
                    text = lines[i + 1].strip()
                    if title and text:  # 确保标题和内容都不为空
                        sections.append({
                            "title": title,
                            "text": text
                        })

            # 确保输出目录存在
            self.PPT_DIR.mkdir(parents=True, exist_ok=True)

            # 生成PPT文件名
            ppt_filename = f"{Path(subtitle_file).stem}.pptx"
            output_path = self.PPT_DIR / ppt_filename

            try:
                # Generate individual PPTs for each section
                for i, section in enumerate(sections):
                    temp_ppt_path = self.CACHE_DIR / f'temp_section_{i}.pptx'
                    self.generate_single_ppt(section["title"], section["text"])
            except Exception as e:
                print(f"Error in PPT generation: {str(e)}")
            finally:
                # 创建新一页
                button = WebDriverWait(self.driver, 30).until(
                    EC.element_to_be_clickable((By.CLASS_NAME, 'button.create_page'))
                )
                button.click()
                self.driver.find_element(By.CLASS_NAME, 'item.document.icon.hoverable').click()

                # 等待加载对话框消失
                WebDriverWait(self.driver, 15).until(
                    EC.invisibility_of_element_located((By.CSS_SELECTOR, ".dialog.scrim.weak.dom_capture_all.wait.active"))
                )

                # 获取所有下载的PPT文件
                temp_ppt_files = sorted(
                    self.CACHE_DIR.glob("*.pptx"),
                    key=lambda x: x.stat().st_ctime
                )

                # 合并所有PPT
                if temp_ppt_files:
                    self.merge_ppts(temp_ppt_files, output_path)
                    
                    # 通过加长宽度设置16:9比例
                    self.set_ppt_aspect_ratio_16_9(output_path)

                # 清理缓存文件
                for temp_file in temp_ppt_files:
                    try:
                        temp_file.unlink()
                    except Exception as e:
                        print(f"Warning: Failed to delete cache file {temp_file}: {str(e)}")

            return ppt_filename

        except Exception as e:
            print(f"Error in PPT generation: {str(e)}")
            raise

    def process_subtitle(self, subtitle_file):
        """Process subtitle file to extract text."""
        try:
            with open(subtitle_file, 'r', encoding='utf-8') as f:
                subtitle = json.load(f)
            return subtitle["transcript"]["text"]
        except Exception as e:
            raise Exception(f"Error processing subtitle file: {str(e)}") 
    

            # INSERT_YOUR_CODE

ppt_service = PPTService()

if __name__ == "__main__":
    import sys
    from pathlib import Path

    # 假设PPTProcessor类已在本文件中定义
    # 创建PPTProcessor实例
    service = PPTService()

    # 指定要合并的PPT文件路径
    ppt_dir = Path("./user_data/cache")
    ppt_files = sorted(ppt_dir.glob("*.pptx"), key=lambda x: x.stat().st_ctime)
    output_path = Path("./user_data/PPT/merged_output.pptx")

    if not ppt_files:
        print("未找到需要合并的PPT文件，请将PPT文件放在 ./test_ppts 目录下。")
        sys.exit(1)

    print(f"将合并以下PPT文件：")
    for f in ppt_files:
        print(f" - {f}")

    try:
        service.merge_ppts(ppt_files, output_path)
        service.set_ppt_aspect_ratio_16_9(output_path)
        print(f"合并完成，输出文件：{output_path}")
    except Exception as e:
        print(f"合并失败: {str(e)}")
