
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):

    # MySQL Database
    MYSQL_HOST: str
    MYSQL_PORT: int
    MYSQL_USER: str
    MYSQL_PASSWORD: str
    MYSQL_DATABASE: str

    # JWT Authentication
    JWT_SECRET_KEY: str

    # Gmail SMTP Configuration
    SMTP_SERVER: str = "smtp.gmail.com"
    SMTP_PORT: int = 465
    SMTP_EMAIL: str
    SMTP_PASSWORD: str

    # Frontend URL
    FRONTEND_URL: str = "http://localhost:5173"

    model_config = SettingsConfigDict(
        env_file=".env",
        extra="ignore"
    )


settings = Settings()
