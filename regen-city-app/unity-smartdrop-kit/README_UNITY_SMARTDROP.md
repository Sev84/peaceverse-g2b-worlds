# SMART-DROP · Unity Okul Bahçesi İzohips, Eğim ve Yağmur Suyu Kiti

Bu klasör, Web 3B prototipinde (`../public/topo-lab.html`) çalışan özelliklerin **Unity Terrain** üzerine birebir uyarlanmış C# bileşenlerini ve izohips shader'ını içerir.

> **Önemli Not:** Bu dosyalar Linux bulut geliştirme ortamında yazılmıştır; Unity Editor içinde derleme/çalışma testi bu ortamda yapılmamıştır. Unity sürümünüze (Built-in / URP) göre materyal ve sahne bağlantılarını aşağıdaki adımlarla doğrulayın.

## İçerik
| Dosya | Görev |
| --- | --- |
| `Shaders/TerrainContours.shader` | Gerçek zamanlı `fwidth()` eş yükselti (izohips) eğrileri, renkli hipsometrik kot skalası ve su birikim kenarı vurgusu |
| `Scripts/SmartDropTopoManager.cs` | İzohips aç/kapat, renkli kot haritası aç/kapat, eküidistans aralığı ve su seviyesi düzlemi kontrolü |
| `Scripts/SlopeElevationProbe.cs` | `Physics.Raycast` ile tıklanan/üzerine gelinen noktanın rakımı (`m`), eğimi (`%` ve `°`), akış yönü ve sınıfı |
| `Scripts/CrossSectionAB.cs` | `A` ve `B` pinleri arasına `LineRenderer` serer, 80 noktada yükselti örnekler, `Δh` / ort. & maks. eğim hesaplar ve CSV dışa aktarır |
| `Scripts/TerraceBrush.cs` | `TerrainData.GetHeights/SetHeights` ile Yükselt / Alçalt / Düzleştir / Yumuşat / **Terasla** fırçası + Geri Al + canlı **Kazı/Dolgu (`m³`)** |
| `Scripts/StormwaterFlowSim.cs` | `D8` en dik iniş akış alanı hesabı ve `ParticleSystem` yağmur damlalarının çukur/yağmur bahçesine akışı |

## Hızlı Kurulum (Unity 2021+ / 2022+ / Unity 6)
1. `unity-smartdrop-kit/` klasörünü projenizin `Assets/SmartDropTopo/` altına kopyalayın.
2. `TerrainContours.shader` dosyasına sağ tıklayıp **Create → Material** seçerek `Mat_TerrainContours` oluşturun.
3. Sahnenizdeki **Terrain** nesnesinin **Terrain Settings → Material** alanına `Mat_TerrainContours` atayın (veya `SmartDropTopoManager` otomatik atar).
   - *URP kullanıyorsanız*: Built-in `CGPROGRAM` yerine **Shader Graph** içinde aynı `Position (World).Y`, `fwidth`, `frac(y / interval)` düğümleriyle eşdeğerini kullanabilir veya Built-in compatibility ayarını kontrol edebilirsiniz.
4. Boş bir `SmartDropTopo` GameObject oluşturup `SmartDropTopoManager`, `SlopeElevationProbe`, `CrossSectionAB`, `TerraceBrush` ve `StormwaterFlowSim` bileşenlerini ekleyin; `targetTerrain`, `waterPlane`, `pinA`, `pinB`, `drapedLine` ve `dropletSystem` referanslarını sürükleyin.
5. UI Toggle/Slider kontrollerini `SmartDropTopoManager.ToggleContours`, `SetContourInterval`, `SetWaterLevel` ve `TerraceBrush.Undo` metodlarına bağlayın.
6. Her fırça darbesinden sonra `crossSection.RebuildProfile()` ve `stormwaterFlowSim.RecomputeFlowField()` çağırarak **A–B kesiti**, **Kazı/Dolgu** ve **yağmur akışını** eş zamanlı güncelleyin.

## Coğrafya & İnşaat Ortak Ders Görevi Önerisi
- Öğrenciler okul bahçesinin mevcut eğimini `SlopeElevationProbe` ile ölçüp **%5'in altı / %5–15 / %15 üstü** alanları belirler.
- `TerraceBrush` (`Terrace` modu, `2 m` kademe) ile yamaç teraslanıp **Kazı / Dolgu (`m³`)** dengesi incelenir.
- `StormwaterFlowSim` ile yağmur suyunun toplandığı alçak havza tespit edilip **yağmur bahçesi / sarnıç** konumu belirlenir.
- `CrossSectionAB.ExportProfileCsv()` çıktısı Padlet paylaşımına eklenir.
