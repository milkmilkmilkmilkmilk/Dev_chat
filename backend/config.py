from pydantic_settings import BaseSettings


class Settings(BaseSettings):
    # Ollama settings
    ollama_base_url: str = "http://localhost:11434"
    ollama_model: str = "llama3.2"
    ollama_timeout: float = 120.0

    # Security settings
    allowed_hosts: list[str] = ["localhost", "127.0.0.1"]

    # Database settings
    db_path: str = "data/security_events.db"

    # Server settings
    host: str = "127.0.0.1"
    port: int = 8000


settings = Settings()
