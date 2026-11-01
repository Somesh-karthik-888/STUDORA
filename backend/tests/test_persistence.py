import os
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from app.database.session import Base
from app.database.models import User, Subject, Task, WellbeingRecord

def test_database_persistence():
    db_path = "studora.db"
    assert os.path.exists(db_path), "studora.db must exist for persistence verification"

    engine = create_engine(f"sqlite:///{db_path}")
    Session = sessionmaker(bind=engine)
    session = Session()

    try:
        # Check that Rahul user persists
        rahul = session.query(User).filter(User.email == "rahul@studora.edu").first()
        assert rahul is not None, "Demo student Rahul must persist in studora.db"
        assert rahul.full_name == "Rahul Sharma"

        # Check subjects persist
        subjects = session.query(Subject).filter(Subject.user_id == rahul.id).all()
        assert len(subjects) >= 5, "Core subjects must persist in database"

        # Check tasks persist
        tasks = session.query(Task).filter(Task.user_id == rahul.id).all()
        assert len(tasks) >= 5, "Academic tasks must persist in database"

        print(f"[PASS] SQLite Database Persistence Verified: Found {len(subjects)} subjects and {len(tasks)} tasks for {rahul.email}.")
    finally:
        session.close()

if __name__ == "__main__":
    test_database_persistence()
