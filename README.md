# Zhuo Linling Portfolio

卓琳凌的个人作品集网站。生产环境部署到阿里云 ECS，并通过 `jolinai.com` 提供访问。

## 阿里云部署

仓库内的部署配置会：

- 将静态文件发布到 `/var/www/zhuo-linling-portfolio`；
- 新增独立的 Nginx 虚拟主机，不覆盖服务器上的其他站点；
- 同时响应 `jolinai.com` 和 `www.jolinai.com`；
- 为静态资源设置长期缓存，为页面启用 SPA 回退。

在 ECS 上把仓库放到任意目录后，以 root 身份执行：

```bash
chmod +x deploy/install.sh
sudo ./deploy/install.sh
```

部署前需要将以下 DNS 记录指向 ECS 公网 IP：

| 主机记录 | 类型 | 记录值 |
| --- | --- | --- |
| `@` | `A` | `47.99.96.189` |
| `www` | `A` | `47.99.96.189` |

DNS 生效后，可使用 Certbot 为站点启用 HTTPS：

```bash
sudo certbot --nginx -d jolinai.com -d www.jolinai.com
```

`render.yaml` 暂时保留，便于在阿里云站点完成验证前继续使用原 Render 地址。
