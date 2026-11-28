# Zhuo Linling Portfolio

卓琳凌的个人作品集网站。生产环境部署到阿里云 ECS，并通过 `jolinai.com` 提供访问。

## 阿里云部署

仓库内的部署配置会：

- 将静态文件发布到宝塔站点目录 `/www/wwwroot/jolinai.com`；
- 新增独立的 Nginx 虚拟主机，不覆盖服务器上的其他站点；
- 同时响应 `jolinai.com` 和 `www.jolinai.com`；
- 为静态资源设置长期缓存，为页面启用 SPA 回退；
- 将 HTTP 自动跳转到 HTTPS，并使用 Let's Encrypt 证书。

脚本会自动识别宝塔 Nginx 的虚拟主机目录。首次部署时，先安装 Certbot 并通过 DNS 验证签发证书：

```bash
sudo /opt/certbot/bin/certbot certonly --manual --preferred-challenges dns \
  -d jolinai.com -d www.jolinai.com
```

按提示在阿里云云解析 DNS 中添加 TXT 记录，证书签发完成后，再以 root 身份执行：

```bash
chmod +x deploy/install.sh
sudo ./deploy/install.sh
```

部署前需要将以下 DNS 记录指向 ECS 公网 IP：

| 主机记录 | 类型 | 记录值 |
| --- | --- | --- |
| `@` | `A` | `47.99.96.189` |
| `www` | `A` | `47.99.96.189` |

当前证书使用手动 DNS 验证，不会自动续期。请在证书到期前重新执行上面的 Certbot 命令并更新 TXT 记录。

阿里云中国大陆节点要求域名完成 ICP 备案；备案通过前，公网访问可能被阿里云拦截并返回 403。

`render.yaml` 暂时保留，便于在阿里云站点完成验证前继续使用原 Render 地址。
