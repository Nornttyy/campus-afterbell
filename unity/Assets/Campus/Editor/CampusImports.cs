using UnityEngine;
using UnityEditor;

sealed class CampusImports:AssetPostprocessor
{
    void OnPreprocessAudio(){
        if(!assetPath.StartsWith("Assets/Campus/Sounds/"))return;
        var importer=(AudioImporter)assetImporter;
        var value=importer.defaultSampleSettings;
        value.compressionFormat=AudioCompressionFormat.Vorbis;
        value.quality=.9f;
        value.loadType=AudioClipLoadType.DecompressOnLoad;
        value.sampleRateSetting=AudioSampleRateSetting.PreserveSampleRate;
        importer.defaultSampleSettings=value;
        importer.forceToMono=false;
    }
    void OnPreprocessTexture(){
        if(assetPath.StartsWith("Assets/Campus/Resources/Finishes/")){
            var t=(TextureImporter)assetImporter;
            t.npotScale=TextureImporterNPOTScale.None;
            t.wrapModeU=TextureWrapMode.Repeat;
            t.wrapModeV=TextureWrapMode.Clamp;
            t.mipmapEnabled=true;t.sRGBTexture=true;
            t.alphaIsTransparency=false;
            t.anisoLevel=4;t.filterMode=FilterMode.Trilinear;
            t.textureCompression=TextureImporterCompression.Uncompressed;
            return;
        }
        if(!assetPath.StartsWith("Assets/Campus/Resources/Effects/")&&!assetPath.StartsWith("Assets/Campus/Resources/Paper/"))return;
        var importer=(TextureImporter)assetImporter;
        importer.npotScale=TextureImporterNPOTScale.None;
        importer.wrapMode=TextureWrapMode.Clamp;
        importer.mipmapEnabled=false;
        importer.alphaIsTransparency=true;
        importer.textureCompression=TextureImporterCompression.Uncompressed;
    }
}
