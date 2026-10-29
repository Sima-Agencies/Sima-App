CREATE TABLE public_profiles(id TEXT PRIMARY KEY,slug TEXT NOT NULL UNIQUE,data TEXT NOT NULL,published INTEGER NOT NULL DEFAULT 1,updated_at TEXT NOT NULL);
CREATE TABLE public_reviews(id TEXT PRIMARY KEY,profile_id TEXT NOT NULL,user_id TEXT NOT NULL,name TEXT NOT NULL,rating INTEGER NOT NULL,body TEXT NOT NULL,status TEXT NOT NULL DEFAULT 'visible',reason TEXT NOT NULL DEFAULT '',created_at TEXT NOT NULL,updated_at TEXT NOT NULL,UNIQUE(profile_id,user_id));
CREATE TABLE review_reports(id TEXT PRIMARY KEY,review_id TEXT NOT NULL,user_id TEXT NOT NULL,reason TEXT NOT NULL,at TEXT NOT NULL,UNIQUE(review_id,user_id));
CREATE TABLE review_quota(user_id TEXT PRIMARY KEY,window INTEGER NOT NULL,count INTEGER NOT NULL);
