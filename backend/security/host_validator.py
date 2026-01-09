def validate_host(host: str | None, allowed_hosts: list[str]) -> bool:
    """
    Hostヘッダを検証する（DNS Rebinding対策）。

    Args:
        host: Hostヘッダの値（例: "localhost:8000"）
        allowed_hosts: 許可するホスト名のリスト

    Returns:
        ホストが許可リストに含まれる場合True
    """
    if not host:
        return False

    # ポート番号を除去（例: "localhost:8000" -> "localhost"）
    host_without_port = host.split(":")[0].lower()

    return host_without_port in allowed_hosts
