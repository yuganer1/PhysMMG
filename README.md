# Physical-Consistency Flow Embedding for Multi-modal Remote Sensing Image Generation

Yiheng Sun<sup>1</sup>, Wenda Zhao<sup>1</sup>, Haojun Tang<sup>1</sup>, Yu Zhang<sup>1</sup>, Haipeng Wang<sup>2</sup>, Qiuhua Lin<sup>1</sup>, Huchuan Lu<sup>1</sup>

<sup>1</sup> Dalian University of Technology &nbsp; · &nbsp; <sup>2</sup> Research Unit 92728 of PLA

[PhysMMG project page](https://yuganer1.github.io/PhysMMG/)

<details>
<summary><strong>Paper</strong></summary>

**Coming soon** · 即将发布

</details>

## Abstract

Remote sensing image generation has progressed from producing images in a single modality to generating spatially aligned multimodal image sets from a single text prompt. Recent methods adopt a data-driven approach to learning the distribution of optical images and use the optical modality as a anchor to guide image generation in other modalities. However, when optical appearance is entangled with the structural cues used for alignment, it may carry over into the target modalities, thereby degrading the quality of the generated images. Predominantly one-way guidance from the optical branch also limits the contribution of non-optical modalities to optical generation and the exchange of complementary cues between them. To address above limitations, we propose a Physical-Consistency Flow Embedding method that uses physical factors obtained through sensor-specific decomposition to supervise flow matching and guide selective cross-modal fusion for the joint generation of optical (OPT), near-infrared (NIR), and synthetic aperture radar (SAR) images. Specifically, we decompose OPT imagery into RGB reflectance appearance and RGB-shared shading, NIR imagery into band-integrated reflectance and NIR spatial shading, and SAR intensity into a mean power field and a multiplicative speckle component. Building on these decompositions, we jointly learn a latent velocity field for each physical factor. During velocity prediction, the cross-modal spatial–semantic alignment module establishes spatial correspondence across factor representations and aligns them with the scene described by the prompt. The cross-modal semantic fusion module then fuses RGB-shared shading, NIR spatial shading, and the SAR mean power field as scene content representations, which enables each modality to draw complementary scene cues from the other modalities. Finally, we sample from the trained model to obtain two physical factors for each modality and then recombine each pair according to sensor-specific imaging physics to reconstruct the corresponding image. The project has been released at https://yuganer1.github.io/PhysMMG/
