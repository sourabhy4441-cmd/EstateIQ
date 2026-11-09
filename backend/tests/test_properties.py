def test_create_property_success(client, auth_headers):
    headers = auth_headers(email="propowner@example.com", password="password123")
    payload = {
        "title": "Modern 2BHK Apartment",
        "city": "Mumbai",
        "property_type": "Apartment",
        "price": 8500000.0,
        "area": 950.0,
        "expected_rent": 35000.0,
    }
    response = client.post("/api/properties/", json=payload, headers=headers)
    assert response.status_code == 201
    data = response.json()
    assert data["title"] == payload["title"]
    assert data["city"] == payload["city"]
    assert data["property_type"] == payload["property_type"]
    assert data["price"] == payload["price"]
    assert data["area"] == payload["area"]
    assert data["expected_rent"] == payload["expected_rent"]
    assert "id" in data
    assert "owner_id" in data


def test_create_property_unauthorized(client):
    payload = {
        "title": "Unauthorized Property",
        "city": "Delhi",
        "property_type": "Villa",
        "price": 12000000.0,
        "area": 2500.0,
        "expected_rent": 60000.0,
    }
    response = client.post("/api/properties/", json=payload)
    assert response.status_code == 401


def test_list_user_properties(client, auth_headers):
    headers = auth_headers(email="listuser@example.com", password="password123")

    # Initially empty
    empty_res = client.get("/api/properties/", headers=headers)
    assert empty_res.status_code == 200
    assert empty_res.json() == []

    # Add 2 properties
    for i in range(1, 3):
        client.post(
            "/api/properties/",
            json={
                "title": f"Property {i}",
                "city": "Bangalore",
                "property_type": "Apartment",
                "price": 5000000.0 * i,
                "area": 800.0 * i,
                "expected_rent": 20000.0 * i,
            },
            headers=headers,
        )

    list_res = client.get("/api/properties/", headers=headers)
    assert list_res.status_code == 200
    properties = list_res.json()
    assert len(properties) == 2


def test_get_single_property_success(client, auth_headers):
    headers = auth_headers(email="singleuser@example.com", password="password123")
    create_res = client.post(
        "/api/properties/",
        json={
            "title": "Lake View Villa",
            "city": "Udaipur",
            "property_type": "Villa",
            "price": 15000000.0,
            "area": 3200.0,
            "expected_rent": 75000.0,
        },
        headers=headers,
    )
    property_id = create_res.json()["id"]

    get_res = client.get(f"/api/properties/{property_id}", headers=headers)
    assert get_res.status_code == 200
    assert get_res.json()["id"] == property_id
    assert get_res.json()["title"] == "Lake View Villa"


def test_get_nonexistent_property(client, auth_headers):
    headers = auth_headers(email="nonexistent@example.com", password="password123")
    get_res = client.get("/api/properties/99999", headers=headers)
    assert get_res.status_code == 404


def test_update_property_success(client, auth_headers):
    headers = auth_headers(email="updateuser@example.com", password="password123")
    create_res = client.post(
        "/api/properties/",
        json={
            "title": "Initial Title",
            "city": "Pune",
            "property_type": "Apartment",
            "price": 6000000.0,
            "area": 1000.0,
            "expected_rent": 25000.0,
        },
        headers=headers,
    )
    property_id = create_res.json()["id"]

    update_payload = {
        "title": "Updated Luxury Apartment",
        "expected_rent": 30000.0,
    }
    update_res = client.put(
        f"/api/properties/{property_id}",
        json=update_payload,
        headers=headers,
    )
    assert update_res.status_code == 200
    data = update_res.json()
    assert data["title"] == "Updated Luxury Apartment"
    assert data["expected_rent"] == 30000.0
    # Unchanged fields remain
    assert data["city"] == "Pune"


def test_delete_property_success(client, auth_headers):
    headers = auth_headers(email="deleteuser@example.com", password="password123")
    create_res = client.post(
        "/api/properties/",
        json={
            "title": "Property to Delete",
            "city": "Chennai",
            "property_type": "Commercial",
            "price": 20000000.0,
            "area": 1500.0,
            "expected_rent": 90000.0,
        },
        headers=headers,
    )
    property_id = create_res.json()["id"]

    delete_res = client.delete(f"/api/properties/{property_id}", headers=headers)
    assert delete_res.status_code == 204

    # Verify subsequent lookup returns 404
    get_res = client.get(f"/api/properties/{property_id}", headers=headers)
    assert get_res.status_code == 404


def test_prevent_cross_user_property_access(client, auth_headers):
    # User A creates a property
    headers_a = auth_headers(email="usera@example.com", password="password123")
    create_res = client.post(
        "/api/properties/",
        json={
            "title": "User A Exclusive Property",
            "city": "Hyderabad",
            "property_type": "Apartment",
            "price": 7000000.0,
            "area": 1100.0,
            "expected_rent": 28000.0,
        },
        headers=headers_a,
    )
    property_id = create_res.json()["id"]

    # User B logs in
    headers_b = auth_headers(email="userb@example.com", password="password123")

    # User B cannot see User A's property in their list
    list_res = client.get("/api/properties/", headers=headers_b)
    assert list_res.status_code == 200
    assert not any(p["id"] == property_id for p in list_res.json())

    # User B cannot retrieve User A's property
    get_res = client.get(f"/api/properties/{property_id}", headers=headers_b)
    assert get_res.status_code == 404

    # User B cannot update User A's property
    update_res = client.put(
        f"/api/properties/{property_id}",
        json={"title": "Hacked Title"},
        headers=headers_b,
    )
    assert update_res.status_code == 404

    # User B cannot delete User A's property
    delete_res = client.delete(f"/api/properties/{property_id}", headers=headers_b)
    assert delete_res.status_code == 404

    # User A can still retrieve the property intact
    owner_get = client.get(f"/api/properties/{property_id}", headers=headers_a)
    assert owner_get.status_code == 200
    assert owner_get.json()["title"] == "User A Exclusive Property"
