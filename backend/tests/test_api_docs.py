def test_api_docs_are_exposed_by_default(client):
    """DEBUG defaults to True, so /docs and the OpenAPI schema stay
    reachable unless a deployment explicitly sets DEBUG=False.
    """
    docs_response = client.get("/docs")
    assert docs_response.status_code == 200

    openapi_response = client.get("/openapi.json")
    assert openapi_response.status_code == 200
