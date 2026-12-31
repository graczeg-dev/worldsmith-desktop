CREATE TABLE IF NOT EXISTS applications(owner TEXT PRIMARY KEY,email TEXT NOT NULL UNIQUE COLLATE NOCASE,details TEXT NOT NULL,status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN('pending','approved','rejected','waitlisted')),notes TEXT NOT NULL DEFAULT '',created INTEGER NOT NULL,agreement TEXT NOT NULL,plan TEXT NOT NULL DEFAULT 'trial' CHECK(plan IN('trial','lite','pro')),activated INTEGER,extra INTEGER DEFAULT 0);
CREATE TRIGGER IF NOT EXISTS seats BEFORE UPDATE OF status ON applications WHEN NEW.status='approved' AND OLD.status!='approved' AND (SELECT count(*) FROM applications WHERE status='approved')>=100 BEGIN SELECT RAISE(ABORT,'capacity'); END;
CREATE TRIGGER IF NOT EXISTS seats_insert BEFORE INSERT ON applications WHEN NEW.status='approved' AND (SELECT count(*) FROM applications WHERE status='approved')>=100 BEGIN SELECT RAISE(ABORT,'capacity'); END;
CREATE TABLE IF NOT EXISTS waitlist(owner TEXT PRIMARY KEY,email TEXT NOT NULL UNIQUE COLLATE NOCASE,country TEXT NOT NULL,marketing INTEGER NOT NULL,created INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS reports(id INTEGER PRIMARY KEY,owner TEXT,email TEXT,kind TEXT,message TEXT,created INTEGER);
CREATE TABLE IF NOT EXISTS events(id INTEGER PRIMARY KEY,actor TEXT,action TEXT,target TEXT,created INTEGER);
CREATE TABLE IF NOT EXISTS outbox(id INTEGER PRIMARY KEY,owner TEXT,kind TEXT,created INTEGER,sent INTEGER,UNIQUE(owner,kind,created));
CREATE TABLE IF NOT EXISTS releases(edition TEXT PRIMARY KEY,version TEXT,object_key TEXT,bytes INTEGER,sha TEXT,notes TEXT,created INTEGER,enabled INTEGER DEFAULT 0);
CREATE TABLE IF NOT EXISTS tickets(hash TEXT PRIMARY KEY,owner TEXT,edition TEXT,sha TEXT,expires INTEGER);
