import re
from PIL import Image
import pytesseract
from datetime import datetime
from typing import Optional, Dict

class OCRService:
    @staticmethod
    def extract_receipt_data(image_path: str) -> Dict[str, Optional[str]]:
        try:
            image = Image.open(image_path)
            text = pytesseract.image_to_string(image, lang="eng+chi_tra")
            
            amount = OCRService._extract_amount(text)
            date_str = OCRService._extract_date(text)
            
            return {
                "amount": amount,
                "date": date_str,
                "raw_text": text
            }
        except Exception as e:
            return {"amount": None, "date": None, "raw_text": "", "error": str(e)}

    @staticmethod
    def _extract_amount(text: str) -> Optional[str]:
        # 尋找金額，例如: 150.00, 1,234.50, 100
        # 假設發票中最大的數字可能是總計
        matches = re.findall(r'[\$NT]*\s*(\d{1,3}(?:,\d{3})*(?:\.\d{2})?)', text)
        if not matches:
            return None
        # 清理並轉換
        amounts = []
        for m in matches:
            try:
                val = float(m.replace(',', ''))
                amounts.append(val)
            except ValueError:
                pass
        
        if amounts:
            return str(max(amounts))
        return None

    @staticmethod
    def _extract_date(text: str) -> Optional[str]:
        # 尋找 YYYY/MM/DD 或 YYYY-MM-DD
        matches = re.search(r'(\d{4})[/-](\d{1,2})[/-](\d{1,2})', text)
        if matches:
            year, month, day = matches.groups()
            try:
                # 驗證日期格式
                date_obj = datetime(int(year), int(month), int(day))
                return date_obj.strftime("%Y-%m-%d")
            except ValueError:
                return None
        return None