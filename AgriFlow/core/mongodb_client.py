import os
import random
from datetime import datetime, timedelta
from decimal import Decimal
import pymongo
import copy

# Global MongoDB Client Cache
_client = None
_parsed_cache = {}

# Districts mapping
MARKET_DISTRICT_MAP = {
    # Ahmedabad
    'ahmedabad': 'Ahmedabad', 'bavla': 'Ahmedabad', 'dhandhuka': 'Ahmedabad', 'sanand': 'Ahmedabad',
    'viramgam': 'Ahmedabad', 'vasana': 'Ahmedabad', 'jamalpur': 'Ahmedabad', 'naroda': 'Ahmedabad',
    'manekchowk': 'Ahmedabad', 'rajnagar': 'Ahmedabad', 'dhandkuka': 'Ahmedabad', 'dholera': 'Ahmedabad',
    'dholka': 'Ahmedabad', 'koth': 'Ahmedabad', 'mandal': 'Ahmedabad', 'sanad': 'Ahmedabad',
    # Amreli
    'amreli': 'Amreli', 'babra': 'Amreli', 'bagasara': 'Amreli', 'damnagar': 'Amreli', 'dhari': 'Amreli',
    'jafrabad': 'Amreli', 'khambha': 'Amreli', 'lathi': 'Amreli', 'rajula': 'Amreli', 'savarkundla': 'Amreli',
    'chalala': 'Amreli', 'timbi': 'Amreli',
    # Anand
    'anand': 'Anand', 'anklav': 'Anand', 'borsad': 'Anand', 'khambhat': 'Anand', 'petlad': 'Anand',
    'sojitra': 'Anand', 'tarapur': 'Anand', 'umreth': 'Anand', 'asodar': 'Anand', 'vasad': 'Anand',
    # Aravalli
    'bayad': 'Aravalli', 'bhiloda': 'Aravalli', 'dhansura': 'Aravalli', 'malpur': 'Aravalli',
    'meghraj': 'Aravalli', 'modasa': 'Aravalli', 'demai': 'Aravalli', 'sadamba': 'Aravalli',
    # Banaskantha
    'banaskantha': 'Banaskantha', 'amirgadh': 'Banaskantha', 'bhabhar': 'Banaskantha', 'danta': 'Banaskantha',
    'dantiwada': 'Banaskantha', 'deesa': 'Banaskantha', 'deodar': 'Banaskantha', 'diyodar': 'Banaskantha',
    'dhanera': 'Banaskantha', 'palanpur': 'Banaskantha', 'radhanpur': 'Banaskantha', 'shihori': 'Banaskantha',
    'suigam': 'Banaskantha', 'thara': 'Banaskantha', 'tharad': 'Banaskantha', 'vadgam': 'Banaskantha',
    'vav': 'Banaskantha', 'lakhani': 'Banaskantha', 'panthawada': 'Banaskantha', 'rampura': 'Banaskantha',
    # Bharuch
    'bharuch': 'Bharuch', 'baruch': 'Bharuch', 'amod': 'Bharuch', 'ankleshwar': 'Bharuch',
    'hansot': 'Bharuch', 'jambusar': 'Bharuch', 'jhagadia': 'Bharuch', 'valia': 'Bharuch',
    'vagara': 'Bharuch', 'netrang': 'Bharuch', 'hasot': 'Bharuch', 'elav': 'Bharuch', 'jhagadiya': 'Bharuch',
    # Bhavnagar
    'bhavnagar': 'Bhavnagar', 'gadhada': 'Bhavnagar', 'gariadhar': 'Bhavnagar', 'ghogha': 'Bhavnagar',
    'mahuva': 'Bhavnagar', 'palitana': 'Bhavnagar', 'sihor': 'Bhavnagar', 'talaja': 'Bhavnagar',
    'umrala': 'Bhavnagar', 'vallabhipur': 'Bhavnagar', 'jeshar': 'Bhavnagar', 'gariyadar': 'Bhavnagar',
    'taleja': 'Bhavnagar',
    # Botad
    'botad': 'Botad', 'barvala': 'Botad', 'ranpur': 'Botad', 'bhabarkot': 'Botad', 'haddad': 'Botad',
    'hadad': 'Botad', 'gadada': 'Botad',
    # Chhota Udepur
    'bodeli': 'Chhota Udepur', 'chhota': 'Chhota Udepur', 'jetpur pavi': 'Chhota Udepur',
    'kawant': 'Chhota Udepur', 'naswadi': 'Chhota Udepur', 'sankheda': 'Chhota Udepur',
    'bodeliu': 'Chhota Udepur', 'chachack': 'Chhota Udepur', 'kalediya': 'Chhota Udepur',
    'nasvadi': 'Chhota Udepur', 'panvad': 'Chhota Udepur', 'tejgarh': 'Chhota Udepur',
    # Dahod
    'dahod': 'Dahod', 'devgadh': 'Dahod', 'dhanpur': 'Dahod', 'fatepura': 'Dahod', 'garbada': 'Dahod',
    'limkheda': 'Dahod', 'sanjeli': 'Dahod', 'jhalod': 'Dahod', 'singvad': 'Dahod', 'devgadhbaria': 'Dahod',
    'piplod': 'Dahod', 'zalod': 'Dahod',
    # Devbhumi Dwarka
    'dwarka': 'Devbhumi Dwarka', 'bhanvad': 'Devbhumi Dwarka', 'bhatiya': 'Devbhumi Dwarka',
    'kalyanpur': 'Devbhumi Dwarka', 'khambhalia': 'Devbhumi Dwarka', 'okha': 'Devbhumi Dwarka',
    'ravul': 'Devbhumi Dwarka', 'khambalia': 'Devbhumi Dwarka',
    # Gandhinagar
    'gandhinagar': 'Gandhinagar', 'degham': 'Gandhinagar', 'dahegam': 'Gandhinagar', 'kalol': 'Gandhinagar',
    'mansa': 'Gandhinagar', 'dehgam': 'Gandhinagar', 'rekhiyal': 'Gandhinagar', 'radheja': 'Gandhinagar',
    'randheja': 'Gandhinagar', 'chiloda': 'Gandhinagar',
    # Gir Somnath
    'somnath': 'Gir Somnath', 'kodinar': 'Gir Somnath', 'sutrapada': 'Gir Somnath', 'talala': 'Gir Somnath',
    'una': 'Gir Somnath', 'veraval': 'Gir Somnath', 'gir': 'Gir Somnath', 'thalkala': 'Gir Somnath',
    # Jamnagar
    'jamnagar': 'Jamnagar', 'dhrol': 'Jamnagar', 'jodiya': 'Jamnagar', 'kalavad': 'Jamnagar',
    'lalpur': 'Jamnagar', 'jamjodhpur': 'Jamnagar', 'jodhpur': 'Jamnagar', 'kalawad': 'Jamnagar',
    # Junagadh
    'junagadh': 'Junagadh', 'bhesan': 'Junagadh', 'mangrol': 'Junagadh', 'mendarda': 'Junagadh',
    'manavadar': 'Junagadh', 'keshod': 'Junagadh', 'malia hatina': 'Junagadh', 'visavadar': 'Junagadh',
    'vanthali': 'Junagadh', 'manavdar': 'Junagadh', 'vanthli': 'Junagadh',
    # Kheda
    'kheda': 'Kheda', 'balasinor': 'Kheda', 'kapadvanj': 'Kheda', 'kathlal': 'Kheda', 'mahudha': 'Kheda',
    'nadiad': 'Kheda', 'mehmedabad': 'Kheda', 'thasra': 'Kheda', 'dakor': 'Kheda', 'vuso': 'Kheda',
    'kapadanj': 'Kheda', 'matar': 'Kheda', 'limbasi': 'Kheda', 'mehmadabad': 'Kheda', 'nadiyad': 'Kheda',
    'chaklasi': 'Kheda', 'piplag': 'Kheda', 'thasara': 'Kheda', 'dokar': 'Kheda',
    # Kutch
    'kutch': 'Kutch', 'abadasa': 'Kutch', 'anjar': 'Kutch', 'bachau': 'Kutch', 'bhachau': 'Kutch',
    'bhuj': 'Kutch', 'gandhidham': 'Kutch', 'lakhpat': 'Kutch', 'mandvi': 'Kutch', 'mundra': 'Kutch',
    'nakhhatrana': 'Kutch', 'nakhatrana': 'Kutch', 'rapar': 'Kutch', 'khadir': 'Kutch',
    # Mahisagar
    'mahisagar': 'Mahisagar', 'balasino': 'Mahisagar', 'khanpur': 'Mahisagar', 'kadana': 'Mahisagar',
    'lunawada': 'Mahisagar', 'santrampur': 'Mahisagar', 'virpur': 'Mahisagar',
    # Mehsana
    'mehsana': 'Mehsana', 'becharaji': 'Mehsana', 'kadi': 'Mehsana', 'kheralu': 'Mehsana',
    'satlasana': 'Mehsana', 'unjha': 'Mehsana', 'vadnagar': 'Mehsana', 'gozaria': 'Mehsana',
    'vijapur': 'Mehsana', 'visnagar': 'Mehsana',
    # Morbi
    'morbi': 'Morbi', 'halvad': 'Morbi', 'tankara': 'Morbi', 'wankaner': 'Morbi', 'maliya miyana': 'Morbi',
    'vankaner': 'Morbi',
    # Narmada
    'narmada': 'Narmada', 'dediapada': 'Narmada', 'sagbara': 'Narmada', 'tilakwada': 'Narmada',
    'nandod': 'Narmada', 'rajpipla': 'Narmada', 'dediyapada': 'Narmada', 'garudeshwar': 'Narmada',
    'garudeshwal': 'Narmada', 'selemba': 'Narmada', 'navgam': 'Narmada',
    # Navsari
    'navsari': 'Navsari', 'bilimora': 'Navsari', 'chikhli': 'Navsari', 'gandevi': 'Navsari',
    'vansda': 'Navsari', 'jalalpore': 'Navsari', 'chikhali': 'Navsari', 'khorgam': 'Navsari',
    # Panchmahal
    'panchmahal': 'Panchmahal', 'ghoghamba': 'Panchmahal', 'halol': 'Panchmahal', 'jambughoda': 'Panchmahal',
    'kalol': 'Panchmahal', 'morva': 'Panchmahal', 'shehra': 'Panchmahal', 'godhra': 'Panchmahal',
    'derol': 'Panchmahal', 'adadara': 'Panchmahal', 'vejalpur': 'Panchmahal', 'gogamba': 'Panchmahal',
    'similiya': 'Panchmahal',
    # Patan
    'patan': 'Patan', 'chanasma': 'Patan', 'harij': 'Patan', 'radhanpur': 'Patan', 'sami': 'Patan',
    'sidhpur': 'Patan', 'vagdod': 'Patan', 'varahi': 'Patan', 'siddhpur': 'Patan', 'chansama': 'Patan',
    # Porbandar
    'porbandar': 'Porbandar', 'kutiyana': 'Porbandar', 'ranavav': 'Porbandar',
    # Rajkot
    'rajkot': 'Rajkot', 'gondal': 'Rajkot', 'jetpur': 'Rajkot', 'jasdan': 'Rajkot', 'dhoraji': 'Rajkot',
    'jamkandorna': 'Rajkot', 'kotda': 'Rajkot', 'paddhari': 'Rajkot', 'uplet': 'Rajkot', 'upleta': 'Rajkot',
    'vadiya': 'Rajkot',
    # Sabarkantha
    'sabarkantha': 'Sabarkantha', 'khedbrahma': 'Sabarkantha', 'himatnagar': 'Sabarkantha',
    'idar': 'Sabarkantha', 'prantij': 'Sabarkantha', 'talod': 'Sabarkantha', 'vadali': 'Sabarkantha',
    'vijaynagar': 'Sabarkantha',
    # Surat
    'surat': 'Surat', 'bardoli': 'Surat', 'chorasi': 'Surat', 'kamrej': 'Surat', 'mahuva': 'Surat',
    'mandvi': 'Surat', 'olpad': 'Surat', 'palsana': 'Surat', 'mangrol': 'Surat', 'vyara': 'Surat',
    'kadod': 'Surat', 'madhi': 'Surat', 'kosamba': 'Surat', 'vankal': 'Surat',
    # Surendranagar
    'surendranagar': 'Surendranagar', 'dasada': 'Surendranagar', 'dhrangadhra': 'Surendranagar',
    'limbdi': 'Surendranagar', 'lakhtar': 'Surendranagar', 'mula': 'Surendranagar', 'sayla': 'Surendranagar',
    'chotila': 'Surendranagar', 'wadhwan': 'Surendranagar', 'patdi': 'Surendranagar', 'thangarh': 'Surendranagar',
    'chotial': 'Surendranagar', 'dhragradhra': 'Surendranagar', 'limdi': 'Surendranagar', 'muli': 'Surendranagar',
    'vadhvan': 'Surendranagar', 'sayala': 'Surendranagar',
    # Tapi
    'tapi': 'Tapi', 'nizar': 'Tapi', 'songadh': 'Tapi', 'uchchhal': 'Tapi', 'vyara': 'Tapi',
    'valod': 'Tapi', 'kukarmunda': 'Tapi', 'uchchal': 'Tapi', 'karod': 'Tapi', 'vyra': 'Tapi',
    'uchhal': 'Tapi',
    # Vadodara
    'vadodara': 'Vadodara', 'dabhoi': 'Vadodara', 'karjan': 'Vadodara', 'padra': 'Vadodara',
    'savli': 'Vadodara', 'sinor': 'Vadodara', 'vaghodia': 'Vadodara', 'daboi': 'Vadodara',
    'shinor': 'Vadodara', 'vagodiya': 'Vadodara',
    # Valsad
    'valsad': 'Valsad', 'dharampur': 'Valsad', 'kaprada': 'Valsad', 'pardi': 'Valsad',
    'umbergaon': 'Valsad', 'vapi': 'Valsad',
    # Dangs
    'dang': 'Dangs', 'ahwa': 'Dangs', 'waghai': 'Dangs', 'subir': 'Dangs', 'vaghai': 'Dangs'
}

def get_mongo_client():
    global _client
    if _client is None:
        base_dir = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
        env_path = os.path.join(base_dir, ".env")
        mongo_url = os.environ.get("MONGODB_URI")

        if not mongo_url and os.path.exists(env_path):
            with open(env_path, "r", encoding="utf-8") as f:
                for line in f:
                    line = line.strip()
                    if not line or line.startswith("#"):
                        continue
                    if line.startswith("MONGODB_URI="):
                        mongo_url = line.split("=", 1)[1].strip()
                        break
                    elif line.startswith("mongodb://") or line.startswith("mongodb+srv://"):
                        mongo_url = line
                        break

        if not mongo_url:
            mongo_url = "mongodb://localhost:27017"

        _client = pymongo.MongoClient(mongo_url)
    return _client

def get_db():
    client = get_mongo_client()
    return client['agriflow_live']

def get_collection():
    db = get_db()
    return db['daily_prices']

_district_name_cache = {}
_commodity_category_cache = {}

def safe_float(val, default=0.0):
    if val is None:
        return default
    try:
        return float(val)
    except (ValueError, TypeError):
        return default

def get_district_name(market_name):
    if market_name in _district_name_cache:
        return _district_name_cache[market_name]
    clean_name = market_name.lower().replace('apmc', '').replace('sub yard', '').strip()
    for keyword, dist in MARKET_DISTRICT_MAP.items():
        if keyword in clean_name:
            _district_name_cache[market_name] = dist
            return dist
    _district_name_cache[market_name] = 'Other'
    return 'Other'

def get_commodity_category(commodity_name):
    if commodity_name in _commodity_category_cache:
        return _commodity_category_cache[commodity_name]
    name_lower = commodity_name.lower()
    
    pulse_keywords = [
        'gram', 'pulse', 'tuwar', 'tur', 'moong', 'urad', 'masur', 'lentil', 
        'lobia', 'moth', 'math', 'mataki', 'arhar', 'kulthi', 'chana', 'chickpea', 
        'pigeon pea', 'avare', 'papadi', 'papadi', 'val', 'valor', 'seam', 'phali', 
        'alasande', 'peas wet', 'peas(dry)', 'peas(green)', 'green peas', 'white peas', 'dry peas'
    ]
    oilseed_keywords = [
        'castor', 'groundnut', 'ground nut', 'mustard', 'sesamum', 'sesame', 'til', 
        'soyabean', 'soybean', 'sunflower', 'safflower', 'linseed', 'ramtil', 
        'ambada', 'raya', 'rayee', 'taramira', 'coconut seed'
    ]
    spice_keywords = [
        'cumin', 'jeera', 'soanf', 'fennel', 'corriander', 'coriander', 'chilli', 
        'ginger', 'garlic', 'turmeric', 'pepper', 'clove', 'cardamom', 'nutmeg', 
        'cinnamon', 'tamarind', 'ajwain', 'ajwan', 'suva', 'dill', 'isabgol', 
        'isabgul', 'asalia', 'kasni', 'pudina', 'mint'
    ]
    grain_keywords = [
        'wheat', 'paddy', 'rice', 'maize', 'corn', 'bajra', 'jowar', 'barley', 
        'ragi', 'millet', 'sabu dan', 'jau', 'sorghum', 'cumbu', 'navane', 'thinai', 
        'kodo', 'samai'
    ]
    fibre_keywords = ['cotton', 'jute', 'kapas', 'sunhemp', 'sanai']
    commercial_keywords = [
        'sugarcane', 'tobacco', 'jaggery', 'gur', 'sugar', 'arecanut', 'betel', 'copra'
    ]
    vegetable_keywords = [
        'potato', 'onion', 'tomato', 'vegetable', 'brinjal', 'cabbage', 'cauliflower', 
        'carrot', 'pumpkin', 'gourd', 'bhindi', 'okra', 'beetroot', 'capsicum', 
        'ivy', 'tinda', 'yam', 'suran', 'colocasia', 'raddish', 'radish', 'drumstick', 
        'spinach', 'cucumber', 'beans', 'tori', 'guwar', 'guar', 'tendli', 'parval', 
        'kundru', 'kantola', 'mogari', 'ratalu', 'turnip', 'leafy'
    ]
    fruit_keywords = [
        'apple', 'banana', 'mango', 'grape', 'orange', 'pomegranate', 'fruit', 
        'papaya', 'guava', 'coconut', 'chiku', 'sapota', 'fig', 'jackfruit', 
        'pineapple', 'watermelon', 'water melon', 'muskmelon', 'dates', 'kharek', 
        'ber', 'jujube', 'seetapal', 'ramphal', 'amla', 'nelli', 'strawberry', 
        'mousambi', 'lemon', 'lime'
    ]
    
    result = 'Others'
    for kw in pulse_keywords:
        if kw in name_lower:
            result = 'Pulses'
            break
    if result == 'Others':
        for kw in oilseed_keywords:
            if kw in name_lower:
                result = 'Oilseeds'
                break
    if result == 'Others':
        for kw in spice_keywords:
            if kw in name_lower:
                result = 'Spices'
                break
    if result == 'Others':
        for kw in grain_keywords:
            if kw in name_lower:
                result = 'Grains'
                break
    if result == 'Others':
        for kw in fibre_keywords:
            if kw in name_lower:
                result = 'Fibres'
                break
    if result == 'Others':
        for kw in commercial_keywords:
            if kw in name_lower:
                result = 'Commercial Crops'
                break
    if result == 'Others':
        for kw in vegetable_keywords:
            if kw in name_lower:
                result = 'Vegetables'
                break
    if result == 'Others':
        for kw in fruit_keywords:
            if kw in name_lower:
                result = 'Fruits'
                break

    _commodity_category_cache[commodity_name] = result
    return result

def get_latest_date():
    """
    Returns the latest available date string (YYYY-MM-DD) in MongoDB.
    Defaults to 2026-07-10 if MongoDB is empty.
    """
    try:
        col = get_collection()
        latest_doc = col.find_one(sort=[('date', -1)])
        if latest_doc:
            return latest_doc['date']
    except Exception as e:
        print(f"Error getting latest date: {e}")
    return "2026-07-10"

def get_available_dates():
    """
    Returns a sorted list of unique date strings (YYYY-MM-DD) available in MongoDB.
    Limits to the latest 30 unique dates for performance and dropdown neatness.
    """
    try:
        col = get_collection()
        dates = col.distinct('date')
        return sorted(dates, reverse=True)[:30]
    except Exception as e:
        print(f"Error getting distinct dates: {e}")
        return []

def parse_document_data(doc):
    """
    Parses a single MongoDB document and performs in-memory aggregations.
    Returns the full market, commodity, and transactions arrays.
    """
    if not doc:
        return {'date': '', 'transactions': [], 'stats': {}, 'all_markets': [], 'all_commodities': []}
        
    date_str = doc.get('date')
    if date_str in _parsed_cache:
        return _parsed_cache[date_str]
    payload = doc.get('payload', {})
    states = payload.get('states', [])
    
    all_markets = {}
    all_commodities = {}
    transactions = []
    
    for state in states:
        if state.get('stateName') != 'Gujarat':
            continue
            
        markets_list = state.get('markets', [])
        for market in markets_list:
            market_name = market.get('marketName')
            if not market_name:
                continue
                
            district = get_district_name(market_name)
            
            # Initialize market entry
            if market_name not in all_markets:
                all_markets[market_name] = {
                    'name': market_name,
                    'district': district,
                    'status': 'No Arrival',
                    'total_arrival': 0.0,
                    'price_sum': 0.0,
                    'price_count': 0
                }
                
            commodities_list = market.get('commodities', [])
            for commodity in commodities_list:
                commodity_name = commodity.get('commodityName')
                if not commodity_name:
                    continue
                    
                commodity_name = commodity_name.strip()
                
                # Check for NIL Transaction
                if "NIL Transaction" in commodity_name:
                    continue
                    
                category = get_commodity_category(commodity_name)
                
                # Initialize commodity entry globally
                if commodity_name not in all_commodities:
                    all_commodities[commodity_name] = {
                        'name': commodity_name,
                        'category': category,
                        'total_arrival': 0.0,
                        'price_sum': 0.0,
                        'price_count': 0
                    }
                    
                # Aggregate variety entries under 'data' list
                data_entries = commodity.get('data', [])
                if data_entries:
                    # Set market as active since it has actual crop trades today
                    all_markets[market_name]['status'] = 'Active'
                    
                    total_arrivals = 0.0
                    min_price = 999999.0
                    max_price = 0.0
                    weighted_price_sum = 0.0
                    
                    for entry in data_entries:
                        arrivals = safe_float(entry.get('arrivals'), 0.0)
                        min_p = safe_float(entry.get('minimumPrice'), 0.0)
                        max_p = safe_float(entry.get('maximumPrice'), 0.0)
                        modal_p = safe_float(entry.get('modalPrice'), 0.0)
                        
                        total_arrivals += arrivals
                        min_price = min(min_price, min_p)
                        max_price = max(max_price, max_p)
                        weighted_price_sum += modal_p * arrivals
                        
                    if min_price == 999999.0:
                        min_price = 0.0
                        
                    if total_arrivals > 0:
                        modal_price = weighted_price_sum / total_arrivals
                    else:
                        modal_price = sum(safe_float(e.get('modalPrice'), 0.0) for e in data_entries) / len(data_entries)
                        
                    # Round to nearest 5
                    min_price = round(min_price / 5) * 5
                    max_price = round(max_price / 5) * 5
                    modal_price = round(modal_price / 5) * 5
                    
                    # Store processed raw transaction
                    transactions.append({
                        'market': market_name,
                        'district': district,
                        'commodity': commodity_name,
                        'category': category,
                        'arrival_quantity': total_arrivals,
                        'min_price': min_price,
                        'max_price': max_price,
                        'modal_price': modal_price,
                    })
                    
                    # Accumulate for market
                    all_markets[market_name]['total_arrival'] += total_arrivals
                    all_markets[market_name]['price_sum'] += modal_price
                    all_markets[market_name]['price_count'] += 1
                    
                    # Accumulate for commodity
                    all_commodities[commodity_name]['total_arrival'] += total_arrivals
                    all_commodities[commodity_name]['price_sum'] += modal_price
                    all_commodities[commodity_name]['price_count'] += 1

    # Convert mapping dictionaries into final lists with calculated averages
    final_markets = []
    for m_name, info in all_markets.items():
        avg_price = info['price_sum'] / max(info['price_count'], 1)
        final_markets.append({
            'name': info['name'],
            'district': info['district'],
            'status': info['status'],
            'total_arrival': info['total_arrival'],
            'avg_price': avg_price
        })
        
    final_commodities = []
    for c_name, info in all_commodities.items():
        avg_price = info['price_sum'] / max(info['price_count'], 1)
        final_commodities.append({
            'name': info['name'],
            'category': info['category'],
            'total_arrival': info['total_arrival'],
            'avg_price': avg_price
        })
        
    # Sort lists alphabetically
    final_markets = sorted(final_markets, key=lambda x: x['name'])
    final_commodities = sorted(final_commodities, key=lambda x: x['name'])

    # Compute daily statistics
    total_markets_count = len(final_markets)
    total_commodities_count = len(final_commodities)
    total_arrival = sum(t['arrival_quantity'] for t in transactions)
    
    avg_modal_price = 0.0
    if total_arrival > 0:
        avg_modal_price = sum(t['modal_price'] * t['arrival_quantity'] for t in transactions) / total_arrival
    elif transactions:
        avg_modal_price = sum(t['modal_price'] for t in transactions) / len(transactions)
        
    highest_tx = max(transactions, key=lambda t: t['modal_price']) if transactions else {'commodity': 'N/A', 'market': 'N/A', 'modal_price': 0.0}
    lowest_tx = min(transactions, key=lambda t: t['modal_price']) if transactions else {'commodity': 'N/A', 'market': 'N/A', 'modal_price': 0.0}
    highest_arrival = max(t['arrival_quantity'] for t in transactions) if transactions else 0.0
    
    # Identify top market & top commodity
    top_market = "N/A"
    if final_markets:
        top_market = max(final_markets, key=lambda x: x['total_arrival'])['name']
        
    top_commodity = "N/A"
    if final_commodities:
        top_commodity = max(final_commodities, key=lambda x: x['total_arrival'])['name']
        
    avg_arrival_per_market = total_arrival / max(total_markets_count, 1)
    active_markets_count = sum(1 for m in final_markets if m['status'] == 'Active')
    
    stats = {
        'total_markets': total_markets_count,
        'active_markets': active_markets_count,
        'total_commodities': total_commodities_count,
        'total_arrival': total_arrival,
        'avg_modal_price': avg_modal_price,
        'highest_tx': highest_tx,
        'lowest_tx': lowest_tx,
        'highest_arrival': highest_arrival,
        'top_market': top_market,
        'top_commodity': top_commodity,
        'avg_arrival_per_market': avg_arrival_per_market,
    }
    
    res = {
        'date': date_str,
        'transactions': transactions,
        'stats': stats,
        'all_markets': final_markets,
        'all_commodities': final_commodities
    }
    _parsed_cache[date_str] = res
    return res

def get_daily_data(date_str):
    """
    Fetches processed data for a specific date from MongoDB.
    """
    try:
        col = get_collection()
        doc = col.find_one({'date': date_str})
        if doc:
            return parse_document_data(doc)
    except Exception as e:
        print(f"Error fetching daily data from MongoDB: {e}")
        
    return {'date': date_str, 'transactions': [], 'stats': {}, 'all_markets': [], 'all_commodities': []}

def get_historical_data_range(start_date_str, end_date_str, commodity_name=None, market_name=None):
    """
    Fetches real documents from MongoDB for the range.
    """
    start_date = datetime.strptime(start_date_str, '%Y-%m-%d').date()
    end_date = datetime.strptime(end_date_str, '%Y-%m-%d').date()
    
    real_docs = {}
    dates_to_fetch = []
    
    # 1. Check cache first
    curr_date = start_date
    while curr_date <= end_date:
        d_str = curr_date.strftime('%Y-%m-%d')
        if d_str in _parsed_cache:
            parsed = _parsed_cache[d_str]
            txs = parsed['transactions']
            if commodity_name:
                txs = [t for t in txs if t['commodity'] == commodity_name]
            if market_name:
                txs = [t for t in txs if t['market'] == market_name]
                
            if txs:
                tot_arr = sum(t['arrival_quantity'] for t in txs)
                avg_p = sum(t['modal_price'] * t['arrival_quantity'] for t in txs) / max(tot_arr, 0.01)
                if tot_arr <= 0:
                    avg_p = sum(t['modal_price'] for t in txs) / len(txs)
                real_docs[d_str] = {
                    'date': d_str,
                    'total_arrival': tot_arr,
                    'avg_price': avg_p
                }
        else:
            dates_to_fetch.append(d_str)
        curr_date += timedelta(days=1)
        
    # 2. Fetch uncached dates from MongoDB using aggregate pipeline
    if dates_to_fetch:
        if commodity_name or market_name:
            try:
                col = get_collection()
                pipeline = [
                    {'$match': {'date': {'$in': dates_to_fetch}}},
                    {'$unwind': '$payload.states'},
                    {'$match': {'payload.states.stateName': 'Gujarat'}},
                    {'$unwind': '$payload.states.markets'},
                ]
                
                if market_name:
                    pipeline.append({'$match': {'payload.states.markets.marketName': market_name}})
                    
                pipeline.append({'$unwind': '$payload.states.markets.commodities'})
                
                if commodity_name:
                    pipeline.append({'$match': {'payload.states.markets.commodities.commodityName': commodity_name}})
                    
                pipeline.extend([
                    {'$unwind': '$payload.states.markets.commodities.data'},
                    {
                        '$project': {
                            'date': '$date',
                            'arrivals': {
                                '$cond': [
                                    {'$isNumber': '$payload.states.markets.commodities.data.arrivals'},
                                    '$payload.states.markets.commodities.data.arrivals',
                                    0.0
                                ]
                            },
                            'modalPrice': {
                                '$cond': [
                                    {'$isNumber': '$payload.states.markets.commodities.data.modalPrice'},
                                    '$payload.states.markets.commodities.data.modalPrice',
                                    0.0
                                ]
                            }
                        }
                    },
                    {
                        '$group': {
                            '_id': '$date',
                            'total_arrival': {'$sum': '$arrivals'},
                            'weighted_price_sum': {'$sum': {'$multiply': ['$modalPrice', '$arrivals']}},
                            'price_count': {'$sum': 1},
                            'price_sum': {'$sum': '$modalPrice'}
                        }
                    },
                    {
                        '$project': {
                            '_id': 0,
                            'date': '$_id',
                            'total_arrival': '$total_arrival',
                            'avg_price': {
                                '$cond': [
                                    {'$gt': ['$total_arrival', 0.0]},
                                    {'$divide': ['$weighted_price_sum', '$total_arrival']},
                                    {
                                        '$cond': [
                                            {'$gt': ['$price_count', 0]},
                                            {'$divide': ['$price_sum', '$price_count']},
                                            0.0
                                        ]
                                    }
                                ]
                            }
                        }
                    }
                ])
                
                cursor = col.aggregate(pipeline)
                for r in cursor:
                    d_str = r['date']
                    real_docs[d_str] = {
                        'date': d_str,
                        'total_arrival': float(r['total_arrival']),
                        'avg_price': float(r['avg_price'])
                    }
            except Exception as e:
                print(f"Error querying aggregation range from MongoDB: {e}")
        else:
            # Fallback to old full document fetch if no filters are specified
            try:
                col = get_collection()
                cursor = col.find({'date': {'$in': dates_to_fetch}})
                for doc in cursor:
                    parsed = parse_document_data(doc)
                    d_str = parsed['date']
                    real_docs[d_str] = {
                        'date': d_str,
                        'total_arrival': sum(t['arrival_quantity'] for t in parsed['transactions']),
                        'avg_price': parsed['stats'].get('avg_modal_price', 0.0)
                    }
            except Exception as e:
                print(f"Error querying range from MongoDB: {e}")
            
    # 3. Iterate dates and merge - only return dates that exist in MongoDB
    result = []
    curr_date = start_date
    while curr_date <= end_date:
        d_str = curr_date.strftime('%Y-%m-%d')
        if d_str in real_docs:
            result.append(real_docs[d_str])
        curr_date += timedelta(days=1)
        
    return result


def get_transactions_in_range(start_date_str, end_date_str):
    """
    Fetches raw variety-aggregated transactions for a date range, utilizing MongoDB
    when available and falling back to mock data.
    """
    start_date = datetime.strptime(start_date_str, '%Y-%m-%d').date()
    end_date = datetime.strptime(end_date_str, '%Y-%m-%d').date()
    
    transactions = []
    curr_date = start_date
    while curr_date <= end_date:
        d_str = curr_date.strftime('%Y-%m-%d')
        day_data = get_daily_data(d_str)
        transactions.extend(day_data.get('transactions', []))
        curr_date += timedelta(days=1)
        
    return transactions

def clear_cache_for_date(date_str):
    """
    Clears cache for a given date string to force re-parsing on next call.
    """
    if date_str in _parsed_cache:
        del _parsed_cache[date_str]
