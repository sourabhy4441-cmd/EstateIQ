from app.models.user import User
from app.models.property import Property
from app.models.analysis import InvestmentAnalysis


def test_user_property_relationship(db_session):
    user = User(email="rel_user@example.com", hashed_password="hashedpassword")
    db_session.add(user)
    db_session.commit()
    db_session.refresh(user)

    prop = Property(
        owner=user,
        title="Relationship Test Villa",
        city="Goa",
        property_type="Villa",
        price=18000000.0,
        area=3000.0,
        expected_rent=80000.0,
    )
    db_session.add(prop)
    db_session.commit()
    db_session.refresh(user)

    assert len(user.properties) == 1
    assert user.properties[0].title == "Relationship Test Villa"
    assert prop.owner.email == "rel_user@example.com"


def test_property_analysis_relationship_and_cascade(db_session):
    user = User(email="analysis_owner@example.com", hashed_password="hashedpassword")
    prop = Property(
        owner=user,
        title="Apartment with Analysis",
        city="Bangalore",
        property_type="Apartment",
        price=9000000.0,
        area=1200.0,
        expected_rent=40000.0,
    )
    analysis = InvestmentAnalysis(
        property=prop,
        user=user,
        loan_amount=7000000.0,
        monthly_emi=60000.0,
        rental_yield=5.33,
        monthly_cash_flow=-20000.0,
        roi=7.5,
    )
    db_session.add_all([user, prop, analysis])
    db_session.commit()
    db_session.refresh(prop)

    assert len(prop.analyses) == 1
    assert prop.analyses[0].loan_amount == 7000000.0
    assert analysis.property.title == "Apartment with Analysis"

    # Delete property and verify analysis is cascade-deleted, but user remains intact
    db_session.delete(prop)
    db_session.commit()

    assert db_session.get(Property, prop.id) is None
    assert db_session.get(InvestmentAnalysis, analysis.id) is None
    # User must not be deleted when property is deleted!
    assert db_session.get(User, user.id) is not None
